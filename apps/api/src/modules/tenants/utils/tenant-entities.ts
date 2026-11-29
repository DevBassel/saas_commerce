import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { User } from '../../users/entities/user.entity';
import { Role } from '../../rbac/entities/role.entity';
import { Permission } from '../../rbac/entities/permission.entity';
import { Product } from '../../products/entities/product.entity';
import { ProductImage } from '../../products/entities/product-image.entity';
import { Category } from '../../categories/entities/category.entity';
import { Cart } from '../../cart/entities/cart.entity';
import { CartItem } from '../../cart/entities/cart-item.entity';
import { Order } from '../../orders/entities/order.entity';
import { OrderItem } from '../../orders/entities/order-item.entity';
import { Payment } from '../../payments/entities/payment.entity';
import { Address } from '../../addresses/entities/address.entity';
import { Coupon } from '../../coupons/entities/coupon.entity';
import { CouponRedemption } from '../../coupons/entities/coupon-redemption.entity';
import { OtpChallenge } from '../../email-otp/entities/otp-challenge.entity';
import { OrderRefund } from '../../payments/entities/order-refund.entity';
import { HeroSlide } from '../../storefront/entities/hero-slide.entity';
import { HeroSlideImageCleanup } from '../../storefront/entities/hero-slide-image-cleanup.entity';

export const TENANT_ENTITIES: PostgresConnectionOptions['entities'] = [
  User,
  Role,
  Permission,
  Product,
  ProductImage,
  Category,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Payment,
  Address,
  Coupon,
  CouponRedemption,
  OtpChallenge,
  OrderRefund,
  HeroSlide,
  HeroSlideImageCleanup,
];
