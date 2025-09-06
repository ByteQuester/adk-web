import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { AgentService } from '../../core/services/agent.service';
import { UsageResponse } from '@your-org/adk-client';

@Component({
  selector: 'app-usage-meter',
  standalone: false,
  template: `
    <div class="usage-meter" *ngIf="usage">
      <div class="usage-info">
        <span class="usage-text">
          {{ usage.used }}/{{ usage.limit }} runs used today
        </span>
        <div class="usage-bar">
          <div 
            class="usage-progress" 
            [style.width.%]="(usage.used / usage.limit) * 100"
            [class.warning]="usage.remaining <= 1"
            [class.danger]="usage.remaining === 0">
          </div>
        </div>
      </div>
      <div class="usage-actions" *ngIf="usage.remaining === 0">
        <button class="upgrade-btn" (click)="onUpgrade()">
          Upgrade to Continue
        </button>
      </div>
    </div>
  `,
  styles: [`
    .usage-meter {
      background: #f5f5f5;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 12px;
      margin: 8px 0;
      font-size: 14px;
    }
    
    .usage-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .usage-text {
      white-space: nowrap;
      color: #666;
    }
    
    .usage-bar {
      flex: 1;
      height: 8px;
      background: #e0e0e0;
      border-radius: 4px;
      overflow: hidden;
    }
    
    .usage-progress {
      height: 100%;
      background: #4caf50;
      transition: width 0.3s ease, background-color 0.3s ease;
    }
    
    .usage-progress.warning {
      background: #ff9800;
    }
    
    .usage-progress.danger {
      background: #f44336;
    }
    
    .usage-actions {
      margin-top: 8px;
      text-align: center;
    }
    
    .upgrade-btn {
      background: #2196f3;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    
    .upgrade-btn:hover {
      background: #1976d2;
    }
  `]
})
export class UsageMeterComponent implements OnInit, OnDestroy {
  usage: UsageResponse | null = null;
  private subscription: Subscription = new Subscription();

  constructor(private agentService: AgentService) {}

  ngOnInit() {
    this.loadUsage();
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  private loadUsage() {
    this.subscription.add(
      this.agentService.getUsage().subscribe({
        next: (usage) => {
          this.usage = usage;
        },
        error: (error) => {
          console.warn('Failed to load usage:', error);
          // Don't show error to user, just hide the meter
          this.usage = null;
        }
      })
    );
  }

  onUpgrade() {
    // TODO: Implement upgrade flow
    alert('Upgrade functionality coming soon!');
  }
}
