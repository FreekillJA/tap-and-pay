import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RestaurantOwner } from './restaurant-owner.entity';
import { Restaurant } from './restaurant.entity';

import { PlatformOwnersController } from './platform-owners.controller';
import { PlatformOwnersService } from './platform-owners.service';

import { PlatformRestaurantsController } from './platform-restaurants.controller';
import { PlatformRestaurantsService } from './platform-restaurants.service';

@Module({
  imports: [TypeOrmModule.forFeature([RestaurantOwner, Restaurant])],
  controllers: [PlatformOwnersController, PlatformRestaurantsController],
  providers: [PlatformOwnersService, PlatformRestaurantsService],
})
export class PlatformModule {}
