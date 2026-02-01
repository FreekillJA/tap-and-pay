import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'restaurant_staff' })
export class RestaurantStaff {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'restaurant_id' })
  restaurantId!: string;

  @Column({ type: 'text', name: 'full_name' })
  fullName!: string;

  @Column({ type: 'text', name: 'role' })
  role!: 'WAITER' | 'KITCHEN' | 'MANAGER';

  @Column({ type: 'bool', name: 'is_active', default: true })
  isActive!: boolean;

  @Column({ type: 'text', name: 'pin_hash', nullable: true })
  pinHash!: string | null;
}
