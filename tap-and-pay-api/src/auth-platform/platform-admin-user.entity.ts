import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'itba', name: 'platform_admin_users' })
export class PlatformAdminUser {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text', name: 'password_hash' })
  passwordHash!: string;

  @Column({ type: 'bool', name: 'is_active', default: true })
  isActive!: boolean;
}
