// restaurant-menu.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RestaurantMenuService } from './restaurant-menu.service';

import { CreateMenuCategoryDto } from './dto/create-menu-category.dto';
import { UpdateMenuCategoryDto } from './dto/update-menu-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import * as fs from 'fs';

function safeExt(originalName: string) {
  const ext = extname(originalName || '').toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return null;
  return ext === '.jpeg' ? '.jpg' : ext;
}

function makeName(ext: string) {
  return `menu_${Date.now()}_${Math.random().toString(16).slice(2)}${ext}`;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

@ApiTags('Restaurant - Menu')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/menu')
export class RestaurantMenuController {
  constructor(private readonly service: RestaurantMenuService) {}

  // ===================== Upload =====================

  @Post('items/upload')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = join(process.cwd(), 'uploads', 'menu');
          ensureDir(dir);
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const ext = safeExt(file.originalname);
          if (!ext) return cb(new Error('Unsupported file type'), '');
          cb(null, makeName(ext));
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (_req, file, cb) => {
        const ext = safeExt(file.originalname);
        if (!ext) return cb(new Error('Only jpg/png/webp allowed'), false);
        cb(null, true);
      },
    }),
  )
  uploadMenuItemImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('file is required');

    // Это сохраняешь в БД в поле image_url:
    // /uploads/menu/<filename>
    return { imageUrl: `/uploads/menu/${file.filename}`, fileName: file.filename };
  }

  // ===================== Categories =====================

  @Get('categories')
  listCategories(@CurrentUser() user: any) {
    return this.service.listCategories(user.restaurantId);
  }

  @Post('categories')
  createCategory(@CurrentUser() user: any, @Body() dto: CreateMenuCategoryDto) {
    return this.service.createCategory(user.restaurantId, dto);
  }

  @Patch('categories/:id')
  updateCategory(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateMenuCategoryDto) {
    return this.service.updateCategory(user.restaurantId, id, dto);
  }

  @Delete('categories/:id')
  deleteCategory(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.deleteCategory(user.restaurantId, id);
  }

  // ===================== Items =====================

  @Get('items')
  listItems(@CurrentUser() user: any, @Query('categoryId') categoryId?: string) {
    return this.service.listItems(user.restaurantId, categoryId);
  }

  @Post('items')
  createItem(@CurrentUser() user: any, @Body() dto: CreateMenuItemDto) {
    return this.service.createItem(user.restaurantId, dto);
  }

  @Patch('items/:id')
  updateItem(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateMenuItemDto) {
    return this.service.updateItem(user.restaurantId, id, dto);
  }

  @Delete('items/:id')
  deleteItem(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.deleteItem(user.restaurantId, id);
  }
}
