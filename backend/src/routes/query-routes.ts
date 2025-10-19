import { Router, Request, Response } from 'express';
import { QueryProcessingService } from '../services/query-processing-service';

const router = Router();
const queryService = new QueryProcessingService();

/**
 * @swagger
 * /api/query:
 *   post:
 *     summary: Process natural language query
 *     description: Converts a natural language question to SQL, executes it, and returns results with explanation
 *     tags: [Query]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/QueryRequest'
 *           examples:
 *             countCustomers:
 *               summary: Count customers
 *               value:
 *                 question: "How many customers are in the database?"
 *             topProducts:
 *               summary: Top products by revenue
 *               value:
 *                 question: "What are the top 3 products by revenue?"
 *             customerOrders:
 *               summary: Customer orders
 *               value:
 *                 question: "How many orders did Alice Johnson place?"
 *             avgRating:
 *               summary: Average rating per category
 *               value:
 *                 question: "What is the average rating per category?"
 *     responses:
 *       200:
 *         description: Query processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueryResponse'
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/query', async (req: Request, res: Response) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Question is required and must be a string'
      });
    }

    const result = await queryService.processNaturalLanguageQuery(question);
    
    return res.json(result);
  } catch (error) {
    console.error('Query processing error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /api/schema:
 *   get:
 *     summary: Get database schema
 *     description: Returns complete database schema including tables, columns, relationships, and row counts
 *     tags: [Schema]
 *     responses:
 *       200:
 *         description: Schema retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SchemaResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/schema', async (req: Request, res: Response) => {
  try {
    const schema = await queryService.getSchema();
    
    return res.json({
      success: true,
      data: schema
    });
  } catch (error) {
    console.error('Schema fetch error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /api/sample/{table}:
 *   get:
 *     summary: Get sample rows from a table
 *     description: Returns sample rows from the specified table for validation and exploration
 *     tags: [Sample]
 *     parameters:
 *       - in: path
 *         name: table
 *         required: true
 *         schema:
 *           type: string
 *           enum: [customers, categories, products, orders, order_items, reviews]
 *         description: Name of the table to sample
 *         example: customers
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *           minimum: 1
 *           maximum: 100
 *         description: Maximum number of rows to return
 *         example: 3
 *     responses:
 *       200:
 *         description: Sample rows retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SampleRowsResponse'
 *       400:
 *         description: Invalid table name
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/sample/:table', async (req: Request, res: Response) => {
  try {
    const { table } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 5;

    if (!table) {
      return res.status(400).json({
        success: false,
        error: 'Table name is required'
      });
    }

    const rows = await queryService.getSampleRows(table, limit);
    
    return res.json({
      success: true,
      data: { rows }
    });
  } catch (error) {
    console.error('Sample rows fetch error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
});

export default router;






