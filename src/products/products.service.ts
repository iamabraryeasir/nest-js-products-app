import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Product as ProductRecord } from '../generated/prisma/client.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import type { Product } from './entities/product.entity.js';

export interface ProductFilters {
  category?: string;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // Return all products, optionally narrowed by the given filters
  async findAll(filters: ProductFilters = {}): Promise<Product[]> {
    const category = filters.category?.trim() || undefined;
    const { inStock, minPrice, maxPrice } = filters;

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(
        'minPrice must be less than or equal to maxPrice',
      );
    }

    const products = await this.prisma.product.findMany({
      where: {
        category: category
          ? { equals: category, mode: 'insensitive' }
          : undefined,
        inStock,
        price:
          minPrice !== undefined || maxPrice !== undefined
            ? { gte: minPrice, lte: maxPrice }
            : undefined,
      },
      orderBy: { createdAt: 'asc' },
    });

    return products.map((product) => this.toProduct(product));
  }

  // Get a specific product with ID
  async findOne(id: string): Promise<Product> {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw this.notFound(id);
    }

    return this.toProduct(product);
  }

  // Get products by category
  findByCategory(category: string): Promise<Product[]> {
    return this.findAll({ category });
  }

  // Creating new product
  async create(dto: CreateProductDto): Promise<Product> {
    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        category: dto.category,
        sizes: [...dto.sizes],
        colors: [...dto.colors],
        inStock: dto.inStock ?? true,
      },
    });

    return this.toProduct(product);
  }

  // Update a product data
  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    try {
      const product = await this.prisma.product.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          price: dto.price,
          category: dto.category,
          sizes: dto.sizes ? [...dto.sizes] : undefined,
          colors: dto.colors ? [...dto.colors] : undefined,
          inStock: dto.inStock,
        },
      });

      return this.toProduct(product);
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw this.notFound(id);
      }

      throw error;
    }
  }

  // Remove a product
  async remove(id: string): Promise<void> {
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw this.notFound(id);
      }

      throw error;
    }
  }

  // createdAt and updatedAt stay internal; the API shape is the Product entity
  private toProduct(row: ProductRecord): Product {
    const { id, name, description, price, category, sizes, colors, inStock } =
      row;

    return {
      id,
      name,
      description,
      price,
      category,
      sizes,
      colors,
      inStock,
    };
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Product with ID "${id}" not found`);
  }

  // Prisma answers P2025 when the row to update or delete is missing
  private isRecordNotFound(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    );
  }
}
