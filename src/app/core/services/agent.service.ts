/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {HttpClient} from '@angular/common/http';
import {Injectable, NgZone, InjectionToken} from '@angular/core';
import {BehaviorSubject, Observable, of, from} from 'rxjs';
import {URLUtil} from '../../../utils/url-util';import {AgentRunRequest} from '../models/AgentRunRequest';
import { createAdkClient, UsageResponse, QuotaError } from '@your-org/adk-client';
import { AuthService } from '../auth/auth.service';

export const AGENT_SERVICE = new InjectionToken<AgentService>('AgentService');

@Injectable({
  providedIn: 'root',
})
export class AgentService {
  apiServerDomain = URLUtil.getApiServerBaseUrl();
  private _currentApp = new BehaviorSubject<string>('');
  currentApp = this._currentApp.asObservable();
  private isLoading = new BehaviorSubject<boolean>(false);
  private client = undefined as ReturnType<typeof createAdkClient> | undefined;

  constructor(
    private http: HttpClient,
    private zone: NgZone,
    private auth: AuthService,
  ) {
    this.client = createAdkClient({
      baseUrl: this.apiServerDomain,
      getToken: async () => this.auth.getAccessToken(),
      requireAuthForListApps: this.auth.requireAuth,
    });
  }

  getApp(): Observable<string> {
    return this.currentApp;
  }

  setApp(name: string) {
    this._currentApp.next(name);
  }

  getLoadingState(): BehaviorSubject<boolean> {
    return this.isLoading;
  }

  runSse(req: AgentRunRequest) {
    this.isLoading.next(true);
    return new Observable<string>((observer) => {
      const self = this;
      let buffer = '';
      const queue: string[] = [];
      let draining = false;

      const drainQueue = () => {
        if (draining) return;
        draining = true;
        const step = () => {
          const data = queue.shift();
          if (data !== undefined) {
            self.zone.run(() => observer.next(data));
            // Yield to the UI between items from the same network chunk
            setTimeout(step, 0);
          } else {
            draining = false;
          }
        };
        setTimeout(step, 0);
      };
      this.client!.runSse?.(req as any, (line: string) => {
        // Mirror previous parsing behavior: only emit after 'data:' prefix
        const effective = line.startsWith('data:') ? line.replace(/^data:\s*/, '') : null;
        if (effective !== null) {
          queue.push(effective);
          if (queue.length) drainQueue();
        }
      }).then(() => {
        this.isLoading.next(false);
        observer.complete();
      }).catch((err: unknown) => {
        if (err instanceof QuotaError) {
          // Handle quota exceeded - show user-friendly message
          const quotaError = {
            type: 'quota_exceeded',
            message: err.message || 'You have used all your free runs for today. Please upgrade to continue.',
            status: err.status
          };
          self.zone.run(() => observer.error(quotaError));
        } else {
          self.zone.run(() => observer.error(err));
        }
      });
    });
  }

  listApps(): Observable<string[]> {
    if (this.apiServerDomain != undefined) {
      return from(this.client!.listApps());
    }
    return new Observable<[]>();
  }

  getUsage(): Observable<UsageResponse> {
    if (this.apiServerDomain != undefined) {
      return from(this.client!.getUsage());
    }
    return new Observable<UsageResponse>();
  }

  health(): Observable<Record<string, unknown>> {
    if (this.apiServerDomain != undefined) {
      return from(this.client!.health());
    }
    return new Observable<Record<string, unknown>>();
  }
}
