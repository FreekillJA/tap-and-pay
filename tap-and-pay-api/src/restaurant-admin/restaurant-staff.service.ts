import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { RestaurantStaff } from './restaurant-staff.entity';
import { CreateStaffDto } from './dto/create-staff.dto';

@Injectable()
export class RestaurantStaffService {
  constructor(
    @InjectRepository(RestaurantStaff)
    private readonly repo: Repository<RestaurantStaff>,
  ) {}

  async create(dto: CreateStaffDto) {
    const pinHash = await bcrypt.hash(dto.pin, 10);

    const staff = this.repo.create({
      restaurantId: dto.restaurantId,
      fullName: dto.fullName,
      role: dto.role,
      isActive: true,
      pinHash,
    });

    return this.repo.save(staff);
  }

  list(restaurantId: string) {
    return this.repo.find({
      where: { restaurantId },
      order: { id: 'DESC' as any },
    });
  }

  async login(restaurantId: string, pin: string) {
    const staff = await this.repo.findOne({
      where: { restaurantId, isActive: true },
      order: { id: 'DESC' as any },
    });

    // MVP: один активный staff на ресторан или последний созданный. Потом сделаем login по staffId.
    if (!staff?.pinHash) throw new UnauthorizedException('Invalid PIN');

    const ok = await bcrypt.compare(pin, staff.pinHash);
    if (!ok) throw new UnauthorizedException('Invalid PIN');

    const secret = process.env.JWT_SECRET!;
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

    const accessToken = jwt.sign(
      { sub: staff.id, role: staff.role, restaurantId: staff.restaurantId },
      secret,
      { expiresIn: expiresIn as any },
    );

    return { accessToken, staff: { id: staff.id, role: staff.role, restaurantId: staff.restaurantId } };
  }
}
