// Global type declarations to resolve missing type definition errors
declare module 'hapi__catbox' {
  const content: any;
  export = content;
}

declare module 'hapi__shot' {
  const content: any;
  export = content;
}

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        riskLevel?: string;
      };
      validationResult?: any;
    }
  }
}

export {}; 