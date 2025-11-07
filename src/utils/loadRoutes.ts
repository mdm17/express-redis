import { Router } from 'express';
import { readdirSync, statSync, existsSync } from 'fs';
import { join, resolve } from 'path';

/**
 * Checks if a value is a valid Express Router
 */
function isValidRouter(router: any): boolean {
  if (!router || (typeof router !== 'object' && typeof router !== 'function')) {
    return false;
  }
  return Array.isArray(router.stack) || 
         typeof router.get === 'function' || 
         typeof router.post === 'function' || 
         typeof router.use === 'function';
}

/**
 * Extracts router from module exports (handles TypeScript/CommonJS interop)
 */
function extractRouter(routeModule: any): Router | null {
  // Try default export first
  if (routeModule.default !== undefined) {
    let exportValue = routeModule.default;
    
    // Handle function exports (TypeScript getter)
    if (typeof exportValue === 'function') {
      // Try getter descriptor to get actual value
      try {
        const descriptor = Object.getOwnPropertyDescriptor(routeModule, 'default');
        if (descriptor?.get) {
          exportValue = descriptor.get.call(routeModule);
        }
      } catch {
        // Fallback to checking properties
      }
      
      // Try to find router in possible locations (nested default, named export, or function itself)
      const possibleRouters = [
        exportValue?.default,
        exportValue?.router,
        exportValue
      ];
      
      for (const possibleRouter of possibleRouters) {
        if (isValidRouter(possibleRouter)) {
          return possibleRouter;
        }
      }
    }
    
    // Handle nested default exports
    if (typeof exportValue === 'object') {
      let current = exportValue;
      while (current && typeof current === 'object') {
        if (isValidRouter(current)) {
          return current;
        }
        current = current.default;
      }
    }
  }
  
  // Try direct router export or named export
  if (routeModule.router && isValidRouter(routeModule.router)) {
    return routeModule.router;
  }
  
  // Try module itself as router
  if (isValidRouter(routeModule)) {
    return routeModule;
  }
  
  return null;
}

/**
 * Requires a module using multiple path strategies
 */
function requireModule(relativePath: string, absolutePath: string): any {
  const pathWithoutExt = relativePath.replace(/\.(ts|js)$/, '');
  
  // Try paths in order: without ext, with ext, absolute
  const paths = [pathWithoutExt, relativePath, absolutePath];
  
  for (const path of paths) {
    try {
      // Clear cache if exists
      try {
        const resolved = require.resolve(path);
        delete require.cache[resolved];
      } catch {
        // Not in cache, continue
      }
      
      return require(path);
    } catch {
      // Try next path
    }
  }
  
  throw new Error(`Cannot require module: ${absolutePath}`);
}

/**
 * Loads all route files from the modules directory automatically
 * Works in both development (ts-node-dev) and production (compiled JS)
 * @param modulesPath - Path to the modules directory (relative to src)
 * @returns Array of routers
 */
export function loadRoutes(modulesPath: string = './modules'): Router[] {
  const routers: Router[] = [];
  
  try {
    // Resolve modules directory path
    const currentDir = typeof __dirname !== 'undefined' 
      ? __dirname 
      : resolve(process.cwd(), 'src', 'utils');
    const srcDir = resolve(currentDir, '..');
    const absoluteModulesPath = resolve(srcDir, modulesPath);
    
    // Get all module directories
    const moduleDirs = readdirSync(absoluteModulesPath).filter(item => {
      return statSync(join(absoluteModulesPath, item)).isDirectory();
    });

    // Load routes from each module
    for (const moduleDir of moduleDirs) {
      try {
        const normalizedModulesPath = modulesPath.replace(/^\.\//, '');
        
        // Try both .ts and .js extensions
        for (const ext of ['.route.ts', '.route.js']) {
          const routeFileName = `${moduleDir}${ext}`;
          const routeFilePath = join(absoluteModulesPath, moduleDir, routeFileName);
          
          if (!existsSync(routeFilePath)) {
            continue;
          }
          
          try {
            // Require the module
            const relativePath = join('..', normalizedModulesPath, moduleDir, routeFileName);
            const routeModule = requireModule(relativePath, routeFilePath);
            
            // Extract router from module
            const router = extractRouter(routeModule);
            
            if (router && isValidRouter(router)) {
              routers.push(router);
              console.log(`✓ Loaded route: ${moduleDir}`);
              break; // Found route, skip other extensions
            } else {
              console.warn(`⚠ Route file ${routeFileName} does not export a valid Express Router`);
            }
          } catch (error: any) {
            console.error(`✗ Error loading route file ${routeFileName}:`, error.message);
          }
        }
      } catch (error) {
        console.error(`✗ Error loading route for module ${moduleDir}:`, error);
      }
    }
  } catch (error) {
    console.error('Error reading modules directory:', error);
  }

  return routers;
}
