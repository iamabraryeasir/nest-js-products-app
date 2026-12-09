import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  ParseFloatPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  AllowAnonymous,
  Roles,
} from '@thallesp/nestjs-better-auth';
import { USER_ROLES } from '../auth/auth-options.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // Browsing the catalogue stays public; changing it needs an admin session.
  @AllowAnonymous()
  @Get()
  findAll(
    @Query('category') category?: string,
    @Query('inStock', new ParseBoolPipe({ optional: true })) inStock?: boolean,
    @Query('minPrice', new ParseFloatPipe({ optional: true }))
    minPrice?: number,
    @Query('maxPrice', new ParseFloatPipe({ optional: true }))
    maxPrice?: number,
  ) {
    return this.productsService.findAll({
      category,
      inStock,
      minPrice,
      maxPrice,
    });
  }

  @AllowAnonymous()
  @Get('category/:category')
  findByCategory(@Param('category') category: string) {
    return this.productsService.findByCategory(category);
  }

  @AllowAnonymous()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Roles([USER_ROLES.admin])
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Roles([USER_ROLES.admin])
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  @Roles([USER_ROLES.admin])
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.productsService.remove(id);
  }
}
