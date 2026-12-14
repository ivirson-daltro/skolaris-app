import { Routes } from '@angular/router';
import { ChildComponent } from './pages/child/child.component';
import { MyChildrenComponent } from './pages/list/my-children.component';

export const MY_CHILDREN_ROUTES: Routes = [
  { path: '', component: MyChildrenComponent },
  // ?tab=tuition abre direto nas mensalidades.
  { path: ':id', component: ChildComponent },
];
