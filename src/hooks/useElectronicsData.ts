import { useState, useEffect } from 'react';
import { storefrontData } from '../services/storefrontData';
import type { Product, Category, Brand, Banner, ProductFilters } from '../types/electronics';

export function useProducts(filters?: ProductFilters) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const filterKey=JSON.stringify(filters||{});
  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      setLoading(true);
      const res = await storefrontData.products(filters);
      if (!cancelled) {
        if (res.success && res.data) {
          setProducts(res.data);
        }
        setLoading(false);
      }
    };
    fetchProducts();
    return () => { cancelled = true; };
  }, [filterKey]);

  return { products, loading };
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchCategories = async () => {
      setLoading(true);
      const res = await storefrontData.categories();
      if (!cancelled) {
        if (res.success && res.data) {
          setCategories(res.data);
        }
        setLoading(false);
      }
    };
    fetchCategories();
    return () => { cancelled = true; };
  }, []);

  return { categories, loading };
}

export function useBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchBrands = async () => {
      setLoading(true);
      const res = await storefrontData.brands();
      if (!cancelled) {
        if (res.success && res.data) {
          setBrands(res.data);
        }
        setLoading(false);
      }
    };
    fetchBrands();
    return () => { cancelled = true; };
  }, []);

  return { brands, loading };
}

export function useBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchBanners = async () => {
      setLoading(true);
      const res = await storefrontData.banners();
      if (!cancelled) {
        if (res.success && res.data) {
          setBanners(res.data);
        }
        setLoading(false);
      }
    };
    fetchBanners();
    return () => { cancelled = true; };
  }, []);

  return { banners, loading };
}
