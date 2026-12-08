import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

// The dummy catalog the app ships with. Explicit ids keep the documented URLs
// (/products/1, /products/2, ...) working; products created through the API get
// UUIDs instead. Staggered createdAt values keep findAll's ordering stable.
const products = [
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
    description: 'Mid-rise 12oz denim jeans with classic five-pocket styling.',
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
].map((product, index) => ({
  ...product,
  createdAt: new Date(Date.UTC(2026, 0, 1) + index * 1000),
}));

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: product,
      create: product,
    });
  }

  console.log(`Seeded ${products.length} products`);
} finally {
  await prisma.$disconnect();
}
