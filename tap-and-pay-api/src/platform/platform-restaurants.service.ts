import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from './restaurant.entity';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';

@Injectable()
export class PlatformRestaurantsService {
  constructor(
    @InjectRepository(Restaurant)
    private readonly repo: Repository<Restaurant>,
  ) {}

  create(dto: CreateRestaurantDto) {
    const r = this.repo.create({
      ownerId: dto.ownerId,
      name: dto.name,
      address: dto.address ?? null,
    });
    return this.repo.save(r);
  }

  list() {
    return this.repo.find({ order: { id: 'DESC' as any } });
  }
}
