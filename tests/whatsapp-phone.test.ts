import {it,expect} from 'vitest';
import {normalizePhone} from '../convex/whatsapp';
it('normalizes Iraqi local digits before generating a WhatsApp pairing code',()=>{
 for(const value of ['7773307755','07773307755','+9647773307755','009647773307755','٧٧٧٣٣٠٧٧٥٥'])expect(normalizePhone(value)).toBe('9647773307755');
 expect(normalizePhone('+447911123456')).toBe('447911123456');
});
