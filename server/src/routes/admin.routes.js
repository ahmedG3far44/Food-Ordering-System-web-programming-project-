import { Router } from "express";
import {
    getDashboardStats,
    getRecentOrders,
    getAllOrders,
    getAllMenuItems,
    getAllCustomers,
    getChartData
} from "../controllers/admin.controller.js";
import adminMiddleware from "../middlewares/adminMiddleware.js";

const router = Router();

// Apply admin middleware to all routes in this file
router.use(adminMiddleware);

// Dashboard Routes
router.get("/stats", getDashboardStats);
router.get("/recent-orders", getRecentOrders);
router.get("/orders", getAllOrders);
router.get("/menu-items", getAllMenuItems);
router.get("/customers", getAllCustomers);
router.get("/chart-data/:chartType", getChartData);

export default router;
