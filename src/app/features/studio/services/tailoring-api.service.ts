import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CvDocument } from '../models/cv.models';
import { PhotoStyle } from '../models/design.options';
import {
  AtsReport,
  ExtractedDocument,
  OfferKeyword,
  TailoringRequest,
  TailoringResponse,
} from '../models/tailoring.models';

export function apiErrorMessage(error: HttpErrorResponse): string {
  const message: unknown = error.error?.message;
  if (error.status === 0) {
    return 'No hay conexión con la API. Comprueba que el backend esté en marcha.';
  }
  if (error.status === 413 && message === 'File too large') {
    return 'El archivo supera los 5 MB.';
  }
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : 'Algo falló en el servidor. Inténtalo de nuevo.';
}

@Injectable({ providedIn: 'root' })
export class TailoringApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  extract(file: File): Observable<ExtractedDocument> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<ExtractedDocument>(`${this.apiUrl}/documents/extract`, body);
  }

  tailor(request: TailoringRequest, apiKey: string): Observable<TailoringResponse> {
    return this.http.post<TailoringResponse>(`${this.apiUrl}/tailoring`, request, {
      headers: apiKey ? { 'x-ai-key': apiKey } : {},
    });
  }

  restylePhoto(
    photo: { portrait: Blob; face: Blob },
    style: Exclude<PhotoStyle, 'backdrop'>,
    description: string,
    apiKey: string,
  ): Observable<{ image: string }> {
    const body = new FormData();
    body.append('portrait', photo.portrait, 'portrait.jpg');
    body.append('face', photo.face, 'face.jpg');
    body.append('style', style);
    if (style === 'custom') body.append('description', description);
    return this.http.post<{ image: string }>(`${this.apiUrl}/photos/style`, body, {
      headers: apiKey ? { 'x-ai-key': apiKey } : {},
    });
  }

  score(cv: CvDocument, keywords: OfferKeyword[]): Observable<AtsReport> {
    return this.http.post<AtsReport>(`${this.apiUrl}/tailoring/score`, { cv, keywords });
  }
}
