import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'order_items' })
export class OrderItem {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'order_id' })
  orderId!: string;

  @Column({ type: 'bigint', name: 'menu_item_id' })
  menuItemId!: string;

  @Column({ type: 'int', default: 1 })
  quantity!: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'unit_price', default: 0 })
  unitPrice!: string;

  @Column({ type: 'text', nullable: true })
  customization!: string | null;

  @Column({ type: 'timestamptz', name: 'created_at', default: () => 'now()' })
  createdAt!: Date;
}
