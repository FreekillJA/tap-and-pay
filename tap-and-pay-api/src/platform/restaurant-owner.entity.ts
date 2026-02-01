import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'restaurant_owners' })
export class RestaurantOwner {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'text', name: 'full_name', nullable: true })
  fullName!: string | null;

  @Column({ type: 'text', name: 'company_name', nullable: true })
  companyName!: string | null;

  @Column({ type: 'text', name: 'tax_id' })
  taxId!: string;

  @Column({ type: 'text', name: 'phone', nullable: true })
  phone!: string | null;

  @Column({ type: 'text', name: 'email', nullable: true })
  email!: string | null;
}
