import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'tables' })
export class RestaurantTable {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'restaurant_id' })
  restaurantId!: string;

  @Column({ type: 'text', name: 'table_number' })
  tableNumber!: string;

  @Column({ type: 'text', name: 'nfc_tag_uid', nullable: true })
  nfcTagUid!: string | null;

  @Column({ type: 'text', name: 'qr_code_url', nullable: true })
  qrCodeUrl!: string | null;

  @Column({ type: 'text', default: 'ACTIVE' })
  status!: 'ACTIVE' | 'INACTIVE';

  @Column({ type: 'timestamptz', name: 'created_at', default: () => 'now()' })
  createdAt!: Date;
}
