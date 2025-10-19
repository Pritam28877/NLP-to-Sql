import swaggerJsdoc from 'swagger-jsdoc';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SQL Engine AI Searcher API',
      version: '1.0.0',
      description: `
A powerful natural language to SQL query engine powered by AI.

## Features
- 🤖 Natural language to SQL conversion using OpenAI
- 🔒 Read-only SQL execution with security checks
- 📊 Schema introspection and relationship mapping
- 🎯 Intelligent query result explanation
- 🛠️ RESTful API endpoints

## Architecture
The system uses 5 core tools:
1. **db_schema_introspect_tool** - Introspects database schema
2. **db_sample_rows_tool** - Retrieves sample rows
3. **nl_to_sql_tool** - Converts natural language to SQL
4. **db_sql_query_tool** - Executes read-only SQL
5. **result_explainer_tool** - Summarizes query results

## Database
Sample e-commerce database with customers, products, orders, and reviews.

## Security
All SQL queries are validated to prevent:
- Data modification (INSERT, UPDATE, DELETE)
- Schema changes (DROP, CREATE, ALTER)
- SQL injection attacks
      `,
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'http://localhost:{port}',
        description: 'Custom port server',
        variables: {
          port: {
            default: '3000',
            description: 'Port number'
          }
        }
      }
    ],
    tags: [
      {
        name: 'Health',
        description: 'Health check and system status'
      },
      {
        name: 'Query',
        description: 'Natural language query processing'
      },
      {
        name: 'Schema',
        description: 'Database schema introspection'
      },
      {
        name: 'Sample',
        description: 'Sample data retrieval'
      }
    ],
    components: {
      schemas: {
        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'ok'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2024-03-15T10:00:00.000Z'
            },
            service: {
              type: 'string',
              example: 'sql-engine-ai-searcher'
            }
          }
        },
        ColumnInfo: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              example: 'customer_id'
            },
            type: {
              type: 'string',
              example: 'INTEGER'
            },
            pk: {
              type: 'boolean',
              example: true
            },
            unique: {
              type: 'boolean',
              example: false
            },
            fk: {
              type: 'object',
              properties: {
                table: { type: 'string' },
                column: { type: 'string' }
              }
            }
          }
        },
        TableInfo: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              example: 'customers'
            },
            columns: {
              type: 'array',
              items: { $ref: '#/components/schemas/ColumnInfo' }
            }
          }
        },
        SchemaResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                tables: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/TableInfo' }
                },
                relationships: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      from: { type: 'string', example: 'orders.customer_id' },
                      to: { type: 'string', example: 'customers.customer_id' }
                    }
                  }
                },
                rowCounts: {
                  type: 'object',
                  additionalProperties: { type: 'number' },
                  example: { customers: 3, products: 4, orders: 4 }
                }
              }
            }
          }
        },
        SampleRowsResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                rows: {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: true
                  },
                  example: [
                    {
                      customer_id: 1,
                      name: 'Alice Johnson',
                      email: 'alice@example.com',
                      city: 'Austin',
                      state: 'TX'
                    }
                  ]
                }
              }
            }
          }
        },
        QueryRequest: {
          type: 'object',
          required: ['question'],
          properties: {
            question: {
              type: 'string',
              description: 'Natural language question to convert to SQL',
              example: 'What are the top 3 products by revenue?'
            }
          }
        },
        ExecutionStep: {
          type: 'object',
          properties: {
            tool: {
              type: 'string',
              example: 'db_schema_introspect_tool'
            },
            duration: {
              type: 'number',
              example: 5
            },
            success: {
              type: 'boolean',
              example: true
            }
          }
        },
        QueryResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            answer: {
              type: 'string',
              example: 'The top product by revenue is the Mechanical Keyboard at $89.99...'
            },
            data: {
              type: 'object',
              properties: {
                columns: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['product_name', 'revenue_cents']
                },
                rows: {
                  type: 'array',
                  items: {
                    type: 'array',
                    items: {}
                  },
                  example: [
                    ['Mechanical Keyboard', 8999],
                    ['Wireless Mouse', 7497]
                  ]
                }
              }
            },
            explanation: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                followUps: {
                  type: 'array',
                  items: { type: 'string' }
                }
              }
            },
            executionSteps: {
              type: 'array',
              items: { $ref: '#/components/schemas/ExecutionStep' }
            },
            totalDuration: {
              type: 'number',
              example: 2008
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'string',
              example: 'Question is required and must be a string'
            }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.ts', './src/app.ts']
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);

