import { BadRequestException } from '@nestjs/common';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(() => {
    service = new ProductsService();
  });

  describe('findAll', () => {
    it('returns every product when no filter is given', () => {
      expect(service.findAll()).toHaveLength(10);
      expect(service.findAll({})).toHaveLength(10);
    });

    it('filters by category, ignoring case and surrounding spaces', () => {
      const results = service.findAll({ category: '  HOODIES ' });

      expect(results.length).toBeGreaterThan(0);
      expect(results.every((product) => product.category === 'Hoodies')).toBe(
        true,
      );
    });

    it('returns an empty list for an unknown category', () => {
      expect(service.findAll({ category: 'Shoes' })).toEqual([]);
    });

    it('treats a blank category as no filter', () => {
      expect(service.findAll({ category: '   ' })).toHaveLength(10);
    });

    it('filters by inStock', () => {
      expect(service.findAll({ inStock: false }).map((p) => p.id)).toEqual([
        '5',
        '10',
      ]);
      expect(service.findAll({ inStock: true })).toHaveLength(8);
    });

    it('filters by price range inclusively', () => {
      const results = service.findAll({ minPrice: 54.99, maxPrice: 64.99 });

      expect(results.map((p) => p.id)).toEqual(['4', '5', '6']);
    });

    it('combines every filter', () => {
      const results = service.findAll({
        category: 'bottoms',
        inStock: true,
        minPrice: 50,
      });

      expect(results.map((p) => p.id)).toEqual(['6', '8']);
    });

    it('rejects a range where minPrice is above maxPrice', () => {
      expect(() => service.findAll({ minPrice: 100, maxPrice: 10 })).toThrow(
        BadRequestException,
      );
    });

    it('does not hand out its internal array', () => {
      service.findAll({ category: 'Hoodies' }).pop();

      expect(service.findAll({ category: 'Hoodies' })).toHaveLength(2);
    });
  });

  describe('findByCategory', () => {
    it('stays case-insensitive', () => {
      expect(service.findByCategory('outerwear').map((p) => p.id)).toEqual([
        '9',
        '10',
      ]);
    });
  });
});
