export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CareerLens API',
    version: '1.0.0',
    description: 'REST API for CareerLens — AI-Powered Job Application Intelligence Platform backed by SQLite & Prisma ORM.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': { get: { summary: 'Health check', responses: { '200': { description: 'OK' } } } },
    '/auth/register': { post: { summary: 'Register new user', responses: { '201': { description: 'Created' } } } },
    '/auth/login': { post: { summary: 'Authenticate user', responses: { '200': { description: 'OK' } } } },
    '/auth/refresh': { post: { summary: 'Rotate refresh token', responses: { '200': { description: 'OK' } } } },
    '/auth/logout': { post: { summary: 'Logout and revoke refresh token', responses: { '200': { description: 'OK' } } } },
    '/resumes/upload': { post: { summary: 'Upload PDF or DOCX resume', responses: { '201': { description: 'Created' } } } },
    '/resumes': { get: { summary: 'List user resumes', responses: { '200': { description: 'OK' } } } },
    '/analysis/{resumeId}': {
      post: { summary: 'Run AI resume analysis', responses: { '201': { description: 'Created' } } },
      get: { summary: 'Get resume analysis history', responses: { '200': { description: 'OK' } } },
    },
    '/job-matches': {
      post: { summary: 'Match resume against job description', responses: { '201': { description: 'Created' } } },
      get: { summary: 'List job matches', responses: { '200': { description: 'OK' } } },
    },
    '/applications': {
      get: { summary: 'List job applications', responses: { '200': { description: 'OK' } } },
      post: { summary: 'Create job application', responses: { '201': { description: 'Created' } } },
    },
    '/skills': {
      get: { summary: 'List user skills', responses: { '200': { description: 'OK' } } },
      post: { summary: 'Add or update skill', responses: { '201': { description: 'Created' } } },
    },
    '/skills/gap-analysis': { get: { summary: 'Compute skill gaps from job matches', responses: { '200': { description: 'OK' } } } },
    '/learning-goals': {
      get: { summary: 'List learning goals', responses: { '200': { description: 'OK' } } },
      post: { summary: 'Create learning goal', responses: { '201': { description: 'Created' } } },
    },
    '/interviews': {
      get: { summary: 'List interviews', responses: { '200': { description: 'OK' } } },
      post: { summary: 'Create interview prep record', responses: { '201': { description: 'Created' } } },
    },
    '/analytics/dashboard': { get: { summary: 'Dashboard metrics from SQLite', responses: { '200': { description: 'OK' } } } },
    '/analytics/applications': { get: { summary: 'Application trend & conversion analytics', responses: { '200': { description: 'OK' } } } },
    '/analytics/skills': { get: { summary: 'Skills analytics', responses: { '200': { description: 'OK' } } } },
    '/notifications': { get: { summary: 'List notifications', responses: { '200': { description: 'OK' } } } },
    '/admin/overview': { get: { summary: 'Admin platform overview', responses: { '200': { description: 'OK' } } } },
    '/admin/users': { get: { summary: 'Admin user management', responses: { '200': { description: 'OK' } } } },
  },
};
