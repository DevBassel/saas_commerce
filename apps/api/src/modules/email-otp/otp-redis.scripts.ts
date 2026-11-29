// Redis time is authoritative for the rolling window, cooldown and expiry.
const CLOCK = `local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)`;

// A cache-only eviction policy could silently forget an entire cooldown/window.
const REQUIRE_STORE = `#!lua
if not string.find(redis.call('INFO', 'memory'), 'maxmemory_policy:noeviction\\r\\n', 1, true) then
  return redis.error_reply('OTP requires noeviction')
end`;
export const PROBE_OTP = `${REQUIRE_STORE}
for _, key in ipairs(KEYS) do
  if not redis.acl_check_cmd('GET', key) or not redis.acl_check_cmd('SET', key, 'probe') then
    return redis.error_reply('OTP key access denied')
  end
end
if not redis.acl_check_cmd('TIME') or not redis.acl_check_cmd('DEL', KEYS[1]) then
  return redis.error_reply('OTP command access denied')
end
return 1`;

// KEYS: active challenge, send history/status. The check path never reserves a send.
export const ISSUE_OTP = `${REQUIRE_STORE}
${CLOCK}
local cooldown, window, limit = tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local raw = redis.call('GET', KEYS[2])
local sends = {}
if raw then
  sends = cjson.decode(raw).sends
  if type(sends) ~= 'table' then return redis.error_reply('Invalid OTP send history') end
end
local last = sends[#sends]
if last and now - last < cooldown then return 0 end
local recent = {}
for _, ts in ipairs(sends) do
  if ts >= now - window then recent[#recent+1] = ts end
end
if #recent >= limit then return 0 end
if ARGV[1] == 'check' then return 1 end

local active = redis.call('GET', KEYS[1])
if active and not raw then return redis.error_reply('OTP state missing') end
if active and cjson.decode(active).id ~= ARGV[6] then return 0 end
local ttl = tonumber(ARGV[5])
local record = cjson.decode(ARGV[7])
record.createdAt = now
recent[#recent+1] = now
local state = { sends = recent, id = record.id, expiresAt = now + ttl,
                status = 'active' }
redis.call('SET', KEYS[2], cjson.encode(state), 'PX', math.max(cooldown, ttl + window))
redis.call('SET', KEYS[1], cjson.encode(record), 'PX', ttl)
return 1`;

// The timing-safe HMAC check in Node applies only to the generation it read.
// Attempts are taken from the current Redis record, never from that snapshot.
export const FINISH_OTP = `${REQUIRE_STORE}
local raw = redis.call('GET', KEYS[2])
local state = raw and cjson.decode(raw)
if ARGV[1] == 'delete' then
  if state then
    state.status = 'OTP_INVALID'
    redis.call('SET', KEYS[2], cjson.encode(state), 'KEEPTTL')
  end
  redis.call('DEL', KEYS[1])
  return 'deleted'
end
if not state then return 'OTP_INVALID' end
local active = redis.call('GET', KEYS[1])
${CLOCK}
if not active then
  if state.status == 'active' or (state.status == 'OTP_TOO_MANY_ATTEMPTS' and now >= state.expiresAt) then
    return 'OTP_EXPIRED'
  end
  if state.status ~= 'OTP_INVALID' and state.status ~= 'OTP_ALREADY_USED' and state.status ~= 'OTP_TOO_MANY_ATTEMPTS' then
    return redis.error_reply('Invalid OTP status')
  end
  return state.status
end
local record = cjson.decode(active)
if record.id ~= state.id or state.status ~= 'active' then return redis.error_reply('OTP state mismatch') end
if now >= state.expiresAt then return 'OTP_EXPIRED' end
if record.id ~= ARGV[2] then return 'OTP_INVALID' end
if ARGV[3] == '1' then
  state.status = 'OTP_ALREADY_USED'
else
  record.attempts = record.attempts + 1
  if record.attempts < record.maxAttempts then
    redis.call('SET', KEYS[1], cjson.encode(record), 'KEEPTTL')
    return 'OTP_INVALID'
  end
  state.status = 'OTP_TOO_MANY_ATTEMPTS'
end
redis.call('SET', KEYS[2], cjson.encode(state), 'KEEPTTL')
redis.call('DEL', KEYS[1])
if ARGV[3] == '1' then return 'verified' end
return 'OTP_INVALID'`;
