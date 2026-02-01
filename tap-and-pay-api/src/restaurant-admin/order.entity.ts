import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'restaurant_id' })
  restaurantId!: string;

  @Column({ type: 'bigint', name: 'table_id' })
  tableId!: string;

  @Column({ type: 'bigint', name: 'session_id', nullable: true })
  sessionId!: string | null;

  @Column({ type: 'text', default: 'NEW' })
  status!: 'NEW' | 'OPEN' | 'SUBMITTED' | 'IN_PROGRESS' | 'DONE' | 'CANCELED' | 'CLOSED';

  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'total_amount', default: 0 })
  totalAmount!: string;

  @Column({ type: 'timestamptz', name: 'created_at', default: () => 'now()' })
  createdAt!: Date;

  @Column({ type: 'timestamptz', name: 'closed_at', nullable: true })
  closedAt!: Date | null;
}
