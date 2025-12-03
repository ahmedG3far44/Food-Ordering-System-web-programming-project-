import myDB from "../config/database.js";

// 1. Get main dashboard stats
export const getDashboardStats = async (req, res) => {
    try {
        const [stats] = await myDB.execute(`
            SELECT
                (SELECT COUNT(*) FROM orders) AS totalOrders,
                (SELECT SUM(total_amount) FROM orders WHERE order_status != 'cancelled') AS totalRevenue,
                (SELECT COUNT(*) FROM users WHERE role = 'customer') AS totalCustomers
        `);
        res.status(200).json({ success: true, data: stats[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};

// 2. Get recent orders (last 5)
// 2. Get recent orders (last 5) with item names
export const getRecentOrders = async (req, res) => {
    try {
        const [orders] = await myDB.execute(`
            SELECT 
                o.order_id, 
                u.name AS customer_name, 
                GROUP_CONCAT(mi.name SEPARATOR ', ') AS items, -- Aggregates item names
                o.total_amount, 
                o.order_status
            FROM orders o
            JOIN users u ON o.user_id = u.user_id
            JOIN order_items oi ON o.order_id = oi.order_id
            JOIN menu_items mi ON oi.item_id = mi.item_id
            GROUP BY o.order_id
            ORDER BY o.created_at DESC
            LIMIT 5
        `);
        res.status(200).json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};


// 3. Get all orders with optional status filter
// 2. Get recent orders (last 5) with item names
export const getAllOrders = async (req, res) => {
    try {
        const [orders] = await myDB.execute(`
            SELECT 
                o.order_id, 
                u.name AS customer_name, 
                GROUP_CONCAT(mi.name SEPARATOR ', ') AS items, -- Aggregates item names
                o.total_amount, 
                o.order_status
            FROM orders o
            JOIN users u ON o.user_id = u.user_id
            JOIN order_items oi ON o.order_id = oi.order_id
            JOIN menu_items mi ON oi.item_id = mi.item_id
            GROUP BY o.order_id
            ORDER BY o.created_at DESC
        `);
        res.status(200).json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};


// 4. Get all menu items
export const getAllMenuItems = async (req, res) => {
    try {
        const [items] = await myDB.execute(
            `SELECT 
            item_id, 
            name, 
            image_url, 
            price,
            CASE 
                WHEN is_available = TRUE THEN 'In Stock'
                ELSE 'Out of stock'
            END AS stock_status
        FROM menu_items;`
        );
        res.status(200).json({ success: true, data: items });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};

// 5. Get all customers
export const getAllCustomers = async (req, res) => {
    try {
        const [customers] = await myDB.execute(`
            SELECT u.user_id, u.name, u.email, COUNT(o.order_id) as total_orders, COALESCE(SUM(o.total_amount), 0) as total_spent,
            DATE_FORMAT(u.created_at, '%Y-%m-%d') AS joined_date
            FROM users u
            LEFT JOIN orders o ON u.user_id = o.user_id
            WHERE u.role = 'customer'
            GROUP BY u.user_id
            ORDER BY u.name
        `);
        res.status(200).json({ success: true, data: customers });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};

// 6. Get data for charts
export const getChartData = async (req, res) => {
    const { chartType } = req.params;
    let query = '';

    try {
        if (chartType === 'sales') {
            // Sales for the current month
            query = `
                SELECT DATE_FORMAT(created_at, '%Y-%m-%d') as date, SUM(total_amount) as total
                FROM orders
                WHERE order_status != 'cancelled' AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())
                GROUP BY date
                ORDER BY date;
            `;
        } else if (chartType === 'popular-items') {
            // Top 5 most popular items
            query = `
                SELECT mi.name, SUM(oi.quantity) as total_sold
                FROM order_items oi
                JOIN menu_items mi ON oi.item_id = mi.item_id
                GROUP BY mi.name
                ORDER BY total_sold DESC
                LIMIT 5;
            `;
        } else if (chartType === 'daily-revenue') {
            // Daily revenue for the last 30 days
            query = `
                SELECT DATE_FORMAT(created_at, '%Y-%m-%d') as date, SUM(total_amount) as total
                FROM orders
                WHERE order_status != 'cancelled' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY date
                ORDER BY date;
            `;
        } else {
            return res.status(400).json({ success: false, message: "Invalid chart type" });
        }

        const [data] = await myDB.execute(query);
        res.status(200).json({ success: true, data });

    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error", error: error.message });
    }
};
