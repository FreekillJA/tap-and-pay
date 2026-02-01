import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantTable } from './table.entity';

type CategoryRow = {
  id: string;
  restaurant_id: string;
  title: string;
  position: number;
  parent_id: string | null;
  created_at: string;
};

type ItemRow = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  price: string;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
};

@Injectable()
export class RestaurantMenuFullService {
  constructor(
    // Берём manager через любой репозиторий (у тебя он точно есть)
    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  async getFull(restaurantId: string) {
    const categories = (await this.tablesRepo.manager.query(
      `select id::text,
              restaurant_id::text,
              title,
              position,
              parent_id::text,
              created_at::text
         from itba.menu_categories
        where restaurant_id = $1
        order by position asc, id asc`,
      [restaurantId],
    )) as CategoryRow[];

    const items = (await this.tablesRepo.manager.query(
      `select id::text,
              restaurant_id::text,
              category_id::text,
              title,
              description,
              price::text,
              image_url,
              is_available,
              created_at::text
         from itba.menu_items
        where restaurant_id = $1
        order by id asc`,
      [restaurantId],
    )) as ItemRow[];

    return {
      restaurantId: String(restaurantId),
      categories,
      items,
    };
  }
}
