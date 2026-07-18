import { Component, Input } from '@angular/core';
import { CategoryCard } from '../category-card/category-card';

@Component({
  selector: 'app-category-grid',
  imports: [CategoryCard],
  templateUrl: './category-grid.html',
  styleUrl: './category-grid.css'
})
export class CategoryGrid {
  @Input({ required: true }) categories: any[] = [];
}
