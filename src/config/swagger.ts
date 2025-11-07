import swaggerJsdoc from 'swagger-jsdoc';
import { SwaggerDefinition } from 'swagger-jsdoc';

const swaggerDefinition: SwaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Express TypeScript API',
    version: '1.0.0',
    description: 'API documentation for Express TypeScript Test API with authentication features',
    contact: {
      name: 'API Support',
      email: 'support@example.com'
    }
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server'
    },
    {
      url: 'https://api.example.com',
      description: 'Production server'
    }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT token obtained from login endpoint. Enter token with or without "Bearer " prefix.'
      },
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
        description: 'API Key for authentication (legacy, use JWT for new endpoints)'
      }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            example: 1
          },
          client_id: {
            type: 'string',
            example: 'client_xxx_xxx'
          },
          name: {
            type: 'string',
            example: 'John Doe'
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com'
          },
          api_key: {
            type: 'string',
            example: 'sk_xxx_xxx'
          }
        }
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: {
            type: 'string',
            example: 'John Doe'
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com'
          }
        }
      },
      LoginRequest: {
        type: 'object',
        required: ['api_key'],
        properties: {
          client_id: {
            type: 'string',
            example: 'client_xxx_xxx',
            description: 'Either client_id or email is required'
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com',
            description: 'Either client_id or email is required'
          },
          api_key: {
            type: 'string',
            example: 'sk_xxx_xxx'
          }
        }
      },
      SuccessResponse: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            example: 'success'
          },
          message: {
            type: 'string',
            example: 'Operation successful'
          },
          data: {
            type: 'object'
          }
        }
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            example: 'error'
          },
          message: {
            type: 'string',
            example: 'Error message'
          }
        }
      }
    }
  },
  tags: [
    {
      name: 'Auth',
      description: 'Authentication endpoints'
    },
    {
      name: 'Usage',
      description: 'Usage statistics and analytics endpoints'
    },
    {
      name: 'Log',
      description: 'Request logging endpoints'
    },
    {
      name: 'Health',
      description: 'Health check endpoints'
    }
  ]
};

const options: swaggerJsdoc.Options = {
  definition: swaggerDefinition,
  apis: ['./src/modules/**/*.route.ts', './src/modules/**/*.controller.ts', './src/app.ts']
};

export const swaggerSpec = swaggerJsdoc(options);

