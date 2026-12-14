import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import {
  ConfirmModalComponent,
  ConfirmModalData,
} from '../components/confirm-modal/confirm-modal.component';

@Injectable({ providedIn: 'root' })
export class ConfirmModalService {
  private readonly dialog = inject(MatDialog);

  open(data: ConfirmModalData): Observable<boolean> {
    const ref = this.dialog.open<ConfirmModalComponent, ConfirmModalData, boolean>(
      ConfirmModalComponent,
      {
        data,
        width: '480px',
        disableClose: true,
      },
    );

    return ref.afterClosed() as Observable<boolean>;
  }
}
