import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  private readonly cacheConfigs: Map<string, string> = new Map([
    // User-specific data (private cache)
    ['/contacts', 'private, max-age=60, stale-while-revalidate=120'],
    ['/contacts/', 'private, max-age=60, stale-while-revalidate=120'],
    ['/dashboard/stats', 'private, max-age=30, stale-while-revalidate=60'],
    ['/activities', 'private, max-age=60, stale-while-revalidate=120'],
    ['/activities/', 'private, max-age=60, stale-while-revalidate=120'],
    ['/pipeline', 'private, max-age=60, stale-while-revalidate=120'],
    ['/pipeline/', 'private, max-age=60, stale-while-revalidate=120'],
    ['/deals', 'private, max-age=60, stale-while-revalidate=120'],
    ['/deals/', 'private, max-age=60, stale-while-revalidate=120'],
    
    // Shared/static data (public cache)
    ['/tags', 'public, max-age=300, stale-while-revalidate=600'],
    ['/tags/', 'public, max-age=300, stale-while-revalidate=600'],
    ['/pipeline/stages', 'public, max-age=300, stale-while-revalidate=600'],
    ['/pipeline/stages/', 'public, max-age=300, stale-while-revalidate=600'],
    ['/teams', 'public, max-age=300, stale-while-revalidate=600'],
    ['/teams/', 'public, max-age=300, stale-while-revalidate=600'],
    ['/roles', 'public, max-age=300, stale-while-revalidate=600'],
    ['/roles/', 'public, max-age=300, stale-while-revalidate=600'],
    
    // No cache endpoints
    ['/health', 'no-store, no-cache, must-revalidate'],
  ]);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const response = context.switchToHttp().getResponse();
    const request = context.switchToHttp().getRequest();

    return next.handle().pipe(
      tap(() => {
        if (request.method === 'GET') {
          const cacheHeader = this.getCacheHeader(request.path);
          if (cacheHeader) {
            response.setHeader('Cache-Control', cacheHeader);
          }
        }
      }),
    );
  }

  private getCacheHeader(path: string): string | undefined {
    // Try exact match first
    if (this.cacheConfigs.has(path)) {
      return this.cacheConfigs.get(path);
    }

    // Try prefix match
    for (const [key, value] of this.cacheConfigs.entries()) {
      if (path.startsWith(key) && key.endsWith('/')) {
        return value;
      }
    }

    return undefined;
  }
}
