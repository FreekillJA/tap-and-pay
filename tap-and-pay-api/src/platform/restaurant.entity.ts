import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'restaurants' })
export class Restaurant {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'owner_id' })
  ownerId!: string;

  @Column({ type: 'text', name: 'name' })
  name!: string;

  @Column({ type: 'text', name: 'address', nullable: true })
  address!: string | null;
}
