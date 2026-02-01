import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { PlatformAdminUser } from './platform-admin-user.entity';

@Injectable()
export class AuthPlatformService {
  constructor(
    @InjectRepository(PlatformAdminUser)
    private readonly repo: Repository<PlatformAdminUser>,
  ) {}

  async login(email: string, password: string) {
    const user = await this.repo.findOne({ where: { email } });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

   const secret = process.env.JWT_SECRET!;
const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

const accessToken = jwt.sign(
  { sub: user.id, role: 'PLATFORM_ADMIN', email: user.email },
  secret,
  { expiresIn: expiresIn as any },
);

    return { accessToken };
  }
}
