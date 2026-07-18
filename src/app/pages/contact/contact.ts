import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../../api.config';

@Component({
  selector: 'app-contact',
  imports: [CommonModule, FormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.css'
})
export class Contact {
  
  formData = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };

  isSubmitting = signal(false);
  submitSuccess = signal(false);
  submitError = signal('');

  async onSubmit() {
    this.isSubmitting.set(true);
    this.submitSuccess.set(false);
    this.submitError.set('');

    try {
      const response = await fetch(`${API_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(this.formData)
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      this.submitSuccess.set(true);
      this.formData = { name: '', email: '', subject: '', message: '' }; 
      
      
      setTimeout(() => this.submitSuccess.set(false), 5000);

    } catch (e: any) {
      this.submitError.set(e.message || 'An error occurred while sending your message. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

}
