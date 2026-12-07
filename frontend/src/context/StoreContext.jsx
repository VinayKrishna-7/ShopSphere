import React, { createContext, useContext, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { DEMO_CATEGORIES, DEMO_INVENTORY, DEMO_PRODUCTS } from '../data/demoData';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

const EMPTY_CART = {
  items: [],
  totalItems: 0,
  subtotal: 0,
  tax: 0,
  shippingFee: 0,
  grandTotal: 0,
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function computeCartTotals(items) {
  const mapped = items.map((item) => ({
    ...item,
    lineTotal: Number((item.unitPrice * item.quantity).toFixed(2)),
  }));
  const subtotal = Number(mapped.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
  const tax = Number((subtotal * 0.08).toFixed(2));
  const shippingFee = subtotal === 0 || subtotal >= 100 ? 0 : 9.99;
  const grandTotal = Number((subtotal + tax + shippingFee).toFixed(2));
  return {
    items: mapped,
    totalItems: mapped.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    tax,
    shippingFee,
    grandTotal,
  };
}

export function StoreProvider({ children }) {
  const { user, demoMode, toggleDemoMode } = useAuth();
  const [products, setProducts] = useState(() => readStorage('shopsphere_demo_products', DEMO_PRODUCTS));
  const [categories, setCategories] = useState(DEMO_CATEGORIES);
  const [inventoryMap, setInventoryMap] = useState(() => readStorage('shopsphere_demo_inventory', DEMO_INVENTORY));
  const [cart, setCart] = useState(() => readStorage('shopsphere_demo_cart', EMPTY_CART));
  const [orders, setOrders] = useState(() => readStorage('shopsphere_demo_orders', []));
  const [payments, setPayments] = useState(() => readStorage('shopsphere_demo_payments', []));
  const [notifications, setNotifications] = useState(() => readStorage('shopsphere_demo_notifications', []));
  const [backendOffline, setBackendOffline] = useState(false);

  const loadCatalog = async () => {
    if (demoMode) {
      setProducts(readStorage('shopsphere_demo_products', DEMO_PRODUCTS));
      setInventoryMap(readStorage('shopsphere_demo_inventory', DEMO_INVENTORY));
      return;
    }
    try {
      const [prodRes, catRes, invRes] = await Promise.all([
        axiosClient.get('/api/products'),
        axiosClient.get('/api/categories'),
        axiosClient.get('/api/inventory'),
      ]);
      if (!Array.isArray(prodRes.data) || !Array.isArray(catRes.data) || !Array.isArray(invRes.data)) {
        setBackendOffline(true);
        toggleDemoMode(true);
        return;
      }
      setProducts(prodRes.data);
      setCategories(catRes.data);
      const map = {};
      invRes.data.forEach((inv) => {
        map[inv.productId] = inv;
      });
      setInventoryMap(map);
      setBackendOffline(false);
    } catch {
      setBackendOffline(true);
      toggleDemoMode(true);
    }
  };

  const loadUserData = async () => {
    if (!user) {
      if (!demoMode) {
        setCart(EMPTY_CART);
        setOrders([]);
        setPayments([]);
        setNotifications([]);
      }
      return;
    }
    if (demoMode) {
      setCart(readStorage('shopsphere_demo_cart', EMPTY_CART));
      setOrders(readStorage('shopsphere_demo_orders', []));
      setPayments(readStorage('shopsphere_demo_payments', []));
      setNotifications(readStorage('shopsphere_demo_notifications', []));
      return;
    }
    try {
      const [cartRes, ordersRes, payRes, notifRes] = await Promise.allSettled([
        axiosClient.get('/api/cart'),
        axiosClient.get('/api/orders/my-orders'),
        axiosClient.get('/api/payments/my-payments'),
        axiosClient.get('/api/notifications/my-notifications'),
      ]);
      if (cartRes.status === 'fulfilled') setCart(cartRes.value.data);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.data);
      if (payRes.status === 'fulfilled') setPayments(payRes.value.data);
      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.data);
    } catch {
      // Handled gracefully per-request
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [demoMode]);

  useEffect(() => {
    loadUserData();
  }, [user, demoMode]);

  const addToCart = async (product, quantity = 1) => {
    if (demoMode) {
      const existing = cart.items.find((i) => i.productId === product.id);
      const updatedItems = existing
        ? cart.items.map((i) =>
            i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i
          )
        : [
            ...cart.items,
            {
              productId: product.id,
              productName: product.name,
              imageUrl: product.imageUrl,
              unitPrice: product.price,
              quantity,
            },
          ];
      const nextCart = computeCartTotals(updatedItems);
      setCart(nextCart);
      writeStorage('shopsphere_demo_cart', nextCart);
      return nextCart;
    }

    const { data } = await axiosClient.post('/api/cart/items', {
      productId: product.id,
      quantity,
      productName: product.name,
      unitPrice: product.price,
      imageUrl: product.imageUrl,
    });
    setCart(data);
    return data;
  };

  const updateCartQuantity = async (productId, quantity) => {
    if (demoMode) {
      const updated =
        quantity <= 0
          ? cart.items.filter((i) => i.productId !== productId)
          : cart.items.map((i) => (i.productId === productId ? { ...i, quantity } : i));
      const nextCart = computeCartTotals(updated);
      setCart(nextCart);
      writeStorage('shopsphere_demo_cart', nextCart);
      return nextCart;
    }

    const { data } = await axiosClient.put(`/api/cart/items/${productId}`, { quantity });
    setCart(data);
    return data;
  };

  const removeFromCart = async (productId) => {
    if (demoMode) {
      const nextCart = computeCartTotals(cart.items.filter((i) => i.productId !== productId));
      setCart(nextCart);
      writeStorage('shopsphere_demo_cart', nextCart);
      return nextCart;
    }

    const { data } = await axiosClient.delete(`/api/cart/items/${productId}`);
    setCart(data);
    return data;
  };

  const placeOrder = async (checkoutData) => {
    if (demoMode) {
      for (const item of cart.items) {
        const inv = inventoryMap[item.productId];
        if (!inv || inv.availableQuantity < item.quantity) {
          throw new Error(`Insufficient stock for ${item.productName}`);
        }
      }

      const orderNumber = 'ORD-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      const orderId = Date.now();
      const txnId = 'TXN-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      const failed = checkoutData.simulatePaymentFailure || checkoutData.cardLastFour === '0000';

      const newOrder = {
        id: orderId,
        orderNumber,
        userId: user.id,
        userEmail: user.email,
        shippingAddress: checkoutData.shippingAddress,
        paymentMethod: checkoutData.paymentMethod,
        status: failed ? 'PAYMENT_FAILED' : 'CONFIRMED',
        totalAmount: cart.grandTotal,
        transactionId: txnId,
        failureReason: failed ? 'Card declined by issuing bank' : null,
        items: cart.items.map((i) => ({ ...i })),
        createdAt: new Date().toISOString(),
      };

      const newPayment = {
        id: orderId + 1,
        orderId,
        orderNumber,
        userId: user.id,
        amount: cart.grandTotal,
        paymentMethod: checkoutData.paymentMethod,
        status: failed ? 'FAILED' : 'SUCCESS',
        transactionId: txnId,
        failureReason: newOrder.failureReason,
        createdAt: new Date().toISOString(),
      };

      if (!failed) {
        const updatedInv = { ...inventoryMap };
        cart.items.forEach((item) => {
          const cur = updatedInv[item.productId];
          updatedInv[item.productId] = {
            ...cur,
            availableQuantity: cur.availableQuantity - item.quantity,
            inStock: cur.availableQuantity - item.quantity > 0,
          };
        });
        setInventoryMap(updatedInv);
        writeStorage('shopsphere_demo_inventory', updatedInv);
        setCart(EMPTY_CART);
        writeStorage('shopsphere_demo_cart', EMPTY_CART);
      }

      const nextOrders = [newOrder, ...orders];
      const nextPayments = [newPayment, ...payments];
      const nextNotifs = [
        {
          id: Date.now(),
          orderNumber,
          type: failed ? 'PAYMENT_FAILED' : 'ORDER_CONFIRMED',
          message: failed
            ? `Payment failed for ${orderNumber}. Reserved items were returned to stock.`
            : `Order ${orderNumber} confirmed (${txnId}).`,
          readStatus: false,
          createdAt: new Date().toISOString(),
        },
        ...notifications,
      ];

      setOrders(nextOrders);
      setPayments(nextPayments);
      setNotifications(nextNotifs);
      writeStorage('shopsphere_demo_orders', nextOrders);
      writeStorage('shopsphere_demo_payments', nextPayments);
      writeStorage('shopsphere_demo_notifications', nextNotifs);

      return newOrder;
    }

    const { data } = await axiosClient.post('/api/orders', {
      shippingAddress: checkoutData.shippingAddress,
      paymentMethod: checkoutData.paymentMethod,
      cardLastFour: checkoutData.cardLastFour,
      simulatePaymentFailure: checkoutData.simulatePaymentFailure,
      items: cart.items.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
      })),
    });

    await loadUserData();
    await loadCatalog();
    return data;
  };

  const trackOrder = async (orderNumber) => {
    if (demoMode) {
      const storedOrders = readStorage('shopsphere_demo_orders', orders);
      const found = storedOrders.find((o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase());
      if (!found) throw new Error(`Order ${orderNumber} not found`);
      return found;
    }
    const { data } = await axiosClient.get(`/api/orders/track/${orderNumber}`);
    return data;
  };

  const updateOrderStatus = async (orderId, status) => {
    if (demoMode) {
      const nextOrders = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
      setOrders(nextOrders);
      writeStorage('shopsphere_demo_orders', nextOrders);
      return;
    }
    await axiosClient.put(`/api/orders/${orderId}/status`, { status });
    await loadUserData();
  };

  const fetchAllOrdersAdmin = async () => {
    if (demoMode) return readStorage('shopsphere_demo_orders', orders);
    const { data } = await axiosClient.get('/api/orders');
    return data;
  };

  const updateStockAdmin = async (productId, availableQuantity) => {
    if (demoMode) {
      const nextInv = {
        ...inventoryMap,
        [productId]: {
          productId,
          availableQuantity: Number(availableQuantity),
          reservedQuantity: 0,
          inStock: Number(availableQuantity) > 0,
        },
      };
      setInventoryMap(nextInv);
      writeStorage('shopsphere_demo_inventory', nextInv);
      return;
    }
    await axiosClient.put(`/api/inventory/${productId}`, { availableQuantity: Number(availableQuantity) });
    await loadCatalog();
  };

  const saveProductAdmin = async (productData, editingId = null) => {
    if (demoMode) {
      const cat = categories.find((c) => c.id === Number(productData.categoryId));
      let nextProducts;
      if (editingId) {
        nextProducts = products.map((p) =>
          p.id === editingId
            ? { ...p, ...productData, categoryId: Number(productData.categoryId), categoryName: cat?.name || '' }
            : p
        );
      } else {
        const newId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
        nextProducts = [
          ...products,
          {
            ...productData,
            id: newId,
            categoryId: Number(productData.categoryId),
            categoryName: cat?.name || '',
            rating: 4.5,
          },
        ];
        const nextInv = {
          ...inventoryMap,
          [newId]: { productId: newId, availableQuantity: 25, reservedQuantity: 0, inStock: true },
        };
        setInventoryMap(nextInv);
        writeStorage('shopsphere_demo_inventory', nextInv);
      }
      setProducts(nextProducts);
      writeStorage('shopsphere_demo_products', nextProducts);
      return;
    }

    if (editingId) {
      await axiosClient.put(`/api/products/${editingId}`, productData);
    } else {
      const { data } = await axiosClient.post('/api/products', productData);
      await axiosClient.put(`/api/inventory/${data.id}`, { availableQuantity: 25 });
    }
    await loadCatalog();
  };

  const deleteProductAdmin = async (id) => {
    if (demoMode) {
      const nextProducts = products.filter((p) => p.id !== id);
      setProducts(nextProducts);
      writeStorage('shopsphere_demo_products', nextProducts);
      return;
    }
    await axiosClient.delete(`/api/products/${id}`);
    await loadCatalog();
  };

  const simulateStandalonePayment = async (payload) => {
    if (demoMode) {
      const failed = payload.simulateFailure || payload.cardLastFour === '0000';
      const txn = {
        id: Date.now(),
        orderId: Number(payload.orderId),
        orderNumber: `ORD-${payload.orderId}`,
        userId: user.id,
        amount: Number(payload.amount),
        paymentMethod: payload.paymentMethod,
        status: failed ? 'FAILED' : 'SUCCESS',
        transactionId: 'TXN-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
        failureReason: failed ? 'Card declined by issuing bank (simulated)' : null,
        createdAt: new Date().toISOString(),
      };
      const nextPayments = [txn, ...payments];
      setPayments(nextPayments);
      writeStorage('shopsphere_demo_payments', nextPayments);
      return txn;
    }

    const { data } = await axiosClient.post('/api/payments/process', {
      ...payload,
      userId: user.id,
      userEmail: user.email,
    });
    await loadUserData();
    return data;
  };

  const markNotificationRead = async (id) => {
    if (demoMode) {
      const nextNotifs = notifications.map((n) => (n.id === id ? { ...n, readStatus: true } : n));
      setNotifications(nextNotifs);
      writeStorage('shopsphere_demo_notifications', nextNotifs);
      return;
    }
    await axiosClient.put(`/api/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readStatus: true } : n)));
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        inventoryMap,
        cart,
        orders,
        payments,
        notifications,
        backendOffline,
        toggleDemoMode,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        placeOrder,
        trackOrder,
        updateOrderStatus,
        fetchAllOrdersAdmin,
        updateStockAdmin,
        saveProductAdmin,
        deleteProductAdmin,
        simulateStandalonePayment,
        markNotificationRead,
        loadCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
