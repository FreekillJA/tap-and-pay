import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

@Injectable()
export class RestaurantMenuService {
  constructor(@InjectEntityManager() private readonly manager: EntityManager) {}

  // ============= CATEGORIES =============

  async listCategories(restaurantId: string) {
    return this.manager.query(
      `select id::text, restaurant_id::text, title, position, parent_id::text, created_at
         from itba.menu_categories
        where restaurant_id = $1
        order by position asc, id asc`,
      [String(restaurantId)],
    );
  }

  async createCategory(restaurantId: string, dto: any) {
    const position = dto.position ?? 0;
    const parentId = dto.parentId ? String(dto.parentId) : null;

    // parentId должен быть в этом же ресторане
    if (parentId) {
      const parent = await this.manager.query(
        `select id from itba.menu_categories where id=$1 and restaurant_id=$2`,
        [parentId, String(restaurantId)],
      );
      if (!parent?.[0]) throw new BadRequestException('Parent category not found in this restaurant');
    }

    const rows = await this.manager.query(
      `insert into itba.menu_categories (restaurant_id, title, position, parent_id)
       values ($1, $2, $3, $4)
       returning id::text, restaurant_id::text, title, position, parent_id::text, created_at`,
      [String(restaurantId), dto.title, position, parentId],
    );

    return rows[0];
  }

  async updateCategory(restaurantId: string, id: string, dto: any) {
    const exists = await this.manager.query(
      `select id from itba.menu_categories where id=$1 and restaurant_id=$2`,
      [String(id), String(restaurantId)],
    );
    if (!exists?.[0]) throw new NotFoundException('Category not found');

    // если обновляют parentId — проверяем, что он в этом ресторане и не равен самому себе
    if (dto.parentId !== undefined) {
      const parentId = dto.parentId === null ? null : String(dto.parentId);

      if (parentId && parentId === String(id)) {
        throw new BadRequestException('Category cannot be parent of itself');
      }

      if (parentId) {
        const parent = await this.manager.query(
          `select id from itba.menu_categories where id=$1 and restaurant_id=$2`,
          [parentId, String(restaurantId)],
        );
        if (!parent?.[0]) throw new BadRequestException('Parent category not found in this restaurant');
      }
    }

    const fields: string[] = [];
    const values: any[] = [String(restaurantId), String(id)];
    let idx = 3;

    if (dto.title !== undefined) { fields.push(`title = $${idx++}`); values.push(dto.title); }
    if (dto.position !== undefined) { fields.push(`position = $${idx++}`); values.push(dto.position); }
    if (dto.parentId !== undefined) {
      const parentId = dto.parentId === null ? null : String(dto.parentId);
      fields.push(`parent_id = $${idx++}`);
      values.push(parentId);
    }

    if (fields.length === 0) throw new BadRequestException('No fields to update');

    const rows = await this.manager.query(
      `update itba.menu_categories
          set ${fields.join(', ')}
        where restaurant_id = $1 and id = $2
      returning id::text, restaurant_id::text, title, position, parent_id::text, created_at`,
      values,
    );

    return rows[0];
  }

  async deleteCategory(restaurantId: string, id: string) {
    // Не дадим удалить категорию, если есть items (MVP-правило, иначе битые данные)
    const cnt = await this.manager.query(
      `select count(*)::int as cnt
         from itba.menu_items
        where restaurant_id = $1 and category_id = $2`,
      [String(restaurantId), String(id)],
    );

    if ((cnt?.[0]?.cnt ?? 0) > 0) {
      throw new BadRequestException('Category has menu items. Move or delete items first.');
    }

    const rows = await this.manager.query(
      `delete from itba.menu_categories
        where restaurant_id = $1 and id = $2
      returning id::text`,
      [String(restaurantId), String(id)],
    );

    if (!rows?.[0]) throw new NotFoundException('Category not found');
    return { deletedId: rows[0].id };
  }

  // ============= ITEMS =============

  async listItems(restaurantId: string, categoryId?: string) {
    const rid = String(restaurantId);

    if (categoryId) {
      return this.manager.query(
        `select id::text, restaurant_id::text, category_id::text, title, description, price::text,
                image_url, is_available, created_at
           from itba.menu_items
          where restaurant_id = $1 and category_id = $2
          order by id asc`,
        [rid, String(categoryId)],
      );
    }

    return this.manager.query(
      `select id::text, restaurant_id::text, category_id::text, title, description, price::text,
              image_url, is_available, created_at
         from itba.menu_items
        where restaurant_id = $1
        order by id asc`,
      [rid],
    );
  }

  async createItem(restaurantId: string, dto: any) {
    // categoryId должен быть в этом же ресторане
    const cat = await this.manager.query(
      `select id from itba.menu_categories where id=$1 and restaurant_id=$2`,
      [String(dto.categoryId), String(restaurantId)],
    );
    if (!cat?.[0]) throw new BadRequestException('Category not found in this restaurant');

    const rows = await this.manager.query(
      `insert into itba.menu_items (restaurant_id, category_id, title, description, price, image_url, is_available)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning id::text, restaurant_id::text, category_id::text, title, description, price::text,
                 image_url, is_available, created_at`,
      [
        String(restaurantId),
        String(dto.categoryId),
        dto.title,
        dto.description ?? null,
        dto.price,
        dto.imageUrl ?? null,
        dto.isAvailable ?? true,
      ],
    );

    return rows[0];
  }

  async updateItem(restaurantId: string, id: string, dto: any) {
    const existing = await this.manager.query(
      `select id from itba.menu_items where id=$1 and restaurant_id=$2`,
      [String(id), String(restaurantId)],
    );
    if (!existing?.[0]) throw new NotFoundException('Menu item not found');

    // Если меняем categoryId — проверяем что категория в этом ресторане
    if (dto.categoryId !== undefined) {
      const cat = await this.manager.query(
        `select id from itba.menu_categories where id=$1 and restaurant_id=$2`,
        [String(dto.categoryId), String(restaurantId)],
      );
      if (!cat?.[0]) throw new BadRequestException('Category not found in this restaurant');
    }

    const fields: string[] = [];
    const values: any[] = [String(restaurantId), String(id)];
    let idx = 3;

    if (dto.categoryId !== undefined) { fields.push(`category_id = $${idx++}`); values.push(String(dto.categoryId)); }
    if (dto.title !== undefined) { fields.push(`title = $${idx++}`); values.push(dto.title); }
    if (dto.description !== undefined) { fields.push(`description = $${idx++}`); values.push(dto.description); }
    if (dto.price !== undefined) { fields.push(`price = $${idx++}`); values.push(dto.price); }
    if (dto.imageUrl !== undefined) { fields.push(`image_url = $${idx++}`); values.push(dto.imageUrl); }
    if (dto.isAvailable !== undefined) { fields.push(`is_available = $${idx++}`); values.push(dto.isAvailable); }

    if (fields.length === 0) throw new BadRequestException('No fields to update');

    const rows = await this.manager.query(
      `update itba.menu_items
          set ${fields.join(', ')}
        where restaurant_id = $1 and id = $2
      returning id::text, restaurant_id::text, category_id::text, title, description, price::text,
                image_url, is_available, created_at`,
      values,
    );

    return rows[0];
  }

  async deleteItem(restaurantId: string, id: string) {
    const rows = await this.manager.query(
      `delete from itba.menu_items
        where restaurant_id = $1 and id = $2
      returning id::text`,
      [String(restaurantId), String(id)],
    );

    if (!rows?.[0]) throw new NotFoundException('Menu item not found');
    return { deletedId: rows[0].id };
  }
}
