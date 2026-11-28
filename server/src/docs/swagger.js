const swaggerJsdoc = require("swagger-jsdoc");

// Each member documents their own endpoints with @openapi comments
// right above the route in their own file under src/routes/.
// The docs page is served at http://localhost:5000/api/docs
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Reddit Clone API",
      version: "1.0.0",
      description: "CSE343 Fall 26 - Team 40",
    },
    servers: [{ url: "http://localhost:5000/api" }],
    components: {
      securitySchemes: {
        fakeUser: { type: "apiKey", in: "header", name: "x-user-id" },
        // Real login: the access token is sent automatically in an httpOnly cookie
        cookieAuth: { type: "apiKey", in: "cookie", name: "accessToken" },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

module.exports = swaggerJsdoc(options);
