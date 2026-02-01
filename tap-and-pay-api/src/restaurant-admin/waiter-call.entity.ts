import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type WaiterCallStatus = 'NEW' | 'IN_PROGRESS' | 'DONE' | 'CANCELED';

@Entity({ schema: 'itba', name: 'waiter_calls' })
export class WaiterCall {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'restaurant_id' })
  restaurantId!: string;

  @Column({ type: 'bigint', name: 'table_id' })
  tableId!: string;

  @Column({ type: 'text', nullable: true })
  reason!: string | null;

  // В БД status = text, поэтому type: 'text'
  @Column({ type: 'text', default: 'NEW' })
  status!: WaiterCallStatus;

  @Column({ type: 'timestamptz', name: 'created_at', default: () => 'now()' })
  createdAt!: Date;

  @Column({ type: 'timestamptz', name: 'handled_at', nullable: true })
  handledAt!: Date | null;

  @Column({ type: 'bigint', name: 'handled_by_staff_id', nullable: true })
  handledByStaffId!: string | null;
}
