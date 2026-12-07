import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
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
  private products: Product[] = [
    {
      id: '1',
      name: 'Classic Cotton T-Shirt',
      description: 'Soft breathable crew-neck t-shirt for everyday wear.',
      price: 24.99,
      category: 'T-Shirts',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'White', 'Navy'],
      inStock: true,
    },
    {
      id: '2',
      name: 'Oversized Graphic Tee',
      description: 'Relaxed-fit heavyweight tee with minimalist chest print.',
      price: 29.99,
      category: 'T-Shirts',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Charcoal', 'Cream'],
      inStock: true,
    },
    {
      id: '3',
      name: 'Striped Long-Sleeve Tee',
      description:
        'Lightweight long-sleeve cotton shirt with yarn-dyed stripes.',
      price: 34.5,
      category: 'T-Shirts',
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Navy/White', 'Olive/Cream'],
      inStock: true,
    },
    {
      id: '4',
      name: 'Fleece Pullover Hoodie',
      description:
        'Warm brushed-fleece hoodie with kangaroo pocket and drawstring hood.',
      price: 54.99,
      category: 'Hoodies',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Heather Gray', 'Black', 'Forest Green'],
      inStock: true,
    },
    {
      id: '5',
      name: 'Heavyweight Zip Hoodie',
      description:
        'Full-zip French terry hoodie with ribbed cuffs and metal zipper.',
      price: 64.99,
      category: 'Hoodies',
      sizes: ['M', 'L', 'XL'],
      colors: ['Black', 'Burgundy'],
      inStock: false,
    },
    {
      id: '6',
      name: 'Slim Fit Chino Pants',
      description:
        'Stretch cotton twill chinos tailored for a clean modern fit.',
      price: 59.0,
      category: 'Bottoms',
      sizes: ['30', '32', '34', '36'],
      colors: ['Khaki', 'Navy', 'Olive'],
      inStock: true,
    },
    {
      id: '7',
      name: 'Relaxed Cargo Joggers',
      description:
        'Utility joggers with elasticated waistband and side cargo pockets.',
      price: 49.99,
      category: 'Bottoms',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'Sand'],
      inStock: true,
    },
    {
      id: '8',
      name: 'Straight-Leg Denim Jeans',
      description:
        'Mid-rise 12oz denim jeans with classic five-pocket styling.',
      price: 74.99,
      category: 'Bottoms',
      sizes: ['30', '32', '34', '36'],
      colors: ['Indigo', 'Washed Black'],
      inStock: true,
    },
    {
      id: '9',
      name: 'Water-Resistant Windbreaker',
      description: 'Packable nylon shell jacket built for wind and light rain.',
      price: 89.99,
      category: 'Outerwear',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Slate Blue', 'Black'],
      inStock: true,
    },
    {
      id: '10',
      name: 'Quilted Puffer Jacket',
      description: 'Insulated lightweight puffer jacket with stand-up collar.',
      price: 119.99,
      category: 'Outerwear',
      sizes: ['M', 'L', 'XL'],
      colors: ['Black', 'Olive'],
      inStock: false,
    },
  ];

  // Return all products, optionally narrowed by the given filters
  findAll(filters: ProductFilters = {}): Product[] {
    const category = filters.category?.trim().toLowerCase() || undefined;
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

    return this.products.filter(
      (product) =>
        (category === undefined ||
          product.category.toLowerCase() === category) &&
        (inStock === undefined || product.inStock === inStock) &&
        (minPrice === undefined || product.price >= minPrice) &&
        (maxPrice === undefined || product.price <= maxPrice),
    );
  }

  // Get a specific product with ID
  findOne(id: string): Product {
    return this.products[this.findIndexOrThrow(id)];
  }

  // Get products by category
  findByCategory(category: string): Product[] {
    return this.findAll({ category });
  }

  // Creating new product
  create(dto: CreateProductDto): Product {
    const product: Product = {
      id: randomUUID(),
      name: dto.name,
      description: dto.description,
      price: dto.price,
      category: dto.category,
      sizes: [...dto.sizes],
      colors: [...dto.colors],
      inStock: dto.inStock ?? true,
    };

    this.products.push(product);
    return product;
  }

  // Update a product data
  update(id: string, dto: UpdateProductDto): Product {
    const index = this.findIndexOrThrow(id);
    const existing = this.products[index];
    const updated: Product = { ...existing, ...dto };

    if (dto.sizes !== undefined) updated.sizes = [...dto.sizes];
    if (dto.colors !== undefined) updated.colors = [...dto.colors];

    this.products[index] = updated;
    return updated;
  }

  // Remove a product
  remove(id: string): Product {
    const index = this.findIndexOrThrow(id);
    const [removed] = this.products.splice(index, 1);
    return removed;
  }

  private findIndexOrThrow(id: string): number {
    const index = this.products.findIndex((product) => product.id === id);
    if (index === -1) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }
    return index;
  }
}
