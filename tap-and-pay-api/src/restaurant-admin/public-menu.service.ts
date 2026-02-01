import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantTable } from './table.entity';

type CategoryRow = {
  id: string;
  restaurant_id: string;
  title: string;
  position: number;
  parent_id: string | null;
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
};

type BaseRow = {
  table_id: string;
  table_number: string;
  table_status: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_address: string | null;
};

@Injectable()
export class PublicMenuService {
  constructor(
    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  async getMenuByTable(tableId: number) {
    // 1) table + restaurant одним запросом + проверка статуса стола
    const tableRow = (await this.tablesRepo.manager.query(
      `select
          t.id::text as table_id,
          t.table_number,
          t.status as table_status,
          r.id::text as restaurant_id,
          r.name as restaurant_name,
          r.address as restaurant_address
       from itba.tables t
       join itba.restaurants r on r.id = t.restaurant_id
       where t.id = $1`,
      [String(tableId)],
    )) as BaseRow[];

    const base = tableRow?.[0];
    if (!base) throw new NotFoundException('Table not found');

    if (String(base.table_status).toUpperCase() !== 'ACTIVE') {
      throw new NotFoundException('Table is not active');
    }

    const restaurantId = base.restaurant_id;

    // 2) категории и items напрямую SQL
    const categories = (await this.tablesRepo.manager.query(
      `select id::text, restaurant_id::text, title, position, parent_id::text
         from itba.menu_categories
        where restaurant_id = $1
        order by position asc, id asc`,
      [restaurantId],
    )) as CategoryRow[];

    const items = (await this.tablesRepo.manager.query(
      `select id::text, restaurant_id::text, category_id::text, title, description, price::text, image_url, is_available
         from itba.menu_items
        where restaurant_id = $1
          and is_available = true
        order by id asc`,
      [restaurantId],
    )) as ItemRow[];

    // 3) группируем items по category_id
    const itemsByCategory = new Map<string, ItemRow[]>();
    for (const it of items) {
      const key = it.category_id ?? 'uncategorized';
      if (!itemsByCategory.has(key)) itemsByCategory.set(key, []);
      itemsByCategory.get(key)!.push(it);
    }

    // 4) строим дерево категорий
    const catById = new Map<string, any>();
    const roots: any[] = [];

    for (const c of categories) {
      catById.set(c.id, {
        id: c.id,
        title: c.title,
        position: c.position,
        parentId: c.parent_id,
        items: itemsByCategory.get(c.id) ?? [],
        children: [],
      });
    }

    for (const c of categories) {
      const node = catById.get(c.id);
      if (c.parent_id && catById.has(c.parent_id)) {
        catById.get(c.parent_id).children.push(node);
      } else {
        roots.push(node);
      }
    }

    // 5) отдельная "без категории" (если есть)
    const uncategorized = itemsByCategory.get('uncategorized') ?? [];
    if (uncategorized.length > 0) {
      roots.push({
        id: 'uncategorized',
        title: 'Uncategorized',
        position: 999999,
        parentId: null,
        items: uncategorized,
        children: [],
      });
    }

    return {
      restaurant: {
        id: String(base.restaurant_id),
        name: base.restaurant_name,
        address: base.restaurant_address,
      },
      table: {
        id: String(base.table_id),
        number: base.table_number,
      },
      categories: roots,
    };
  }
}
