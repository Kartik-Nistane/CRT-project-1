import type { GarmentType } from './types'

export type MeasurementTemplateItem = {
  key: string
  label: string
}

export const measurementTemplates: Record<GarmentType, MeasurementTemplateItem[]> =
  {
    SHIRT: [
      { key: 'length', label: 'Length' },
      { key: 'shoulder', label: 'Shoulder' },
      { key: 'chest', label: 'Chest' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hip' },
      { key: 'sleeve', label: 'Sleeve Length' },
      { key: 'bicep', label: 'Bicep' },
      { key: 'cuff', label: 'Cuff' },
      { key: 'neck', label: 'Neck' },
    ],
    PANT: [
      { key: 'length', label: 'Length' },
      { key: 'waist', label: 'Waist' },
      { key: 'seat', label: 'Seat/Hip' },
      { key: 'thigh', label: 'Thigh' },
      { key: 'knee', label: 'Knee' },
      { key: 'bottom', label: 'Bottom' },
      { key: 'inseam', label: 'Inseam' },
      { key: 'rise', label: 'Rise' },
    ],
    BLOUSE: [
      { key: 'length', label: 'Length' },
      { key: 'shoulder', label: 'Shoulder' },
      { key: 'bust', label: 'Bust' },
      { key: 'underbust', label: 'Underbust' },
      { key: 'waist', label: 'Waist' },
      { key: 'sleeve', label: 'Sleeve Length' },
      { key: 'armhole', label: 'Armhole' },
      { key: 'neck_front', label: 'Neck Front' },
      { key: 'neck_back', label: 'Neck Back' },
    ],
    KURTA: [
      { key: 'length', label: 'Length' },
      { key: 'shoulder', label: 'Shoulder' },
      { key: 'chest', label: 'Chest' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hip' },
      { key: 'sleeve', label: 'Sleeve Length' },
      { key: 'armhole', label: 'Armhole' },
      { key: 'neck', label: 'Neck' },
    ],
    SUIT: [
      { key: 'coat_length', label: 'Coat Length' },
      { key: 'shoulder', label: 'Shoulder' },
      { key: 'chest', label: 'Chest' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hip' },
      { key: 'sleeve', label: 'Sleeve Length' },
      { key: 'pant_length', label: 'Pant Length' },
      { key: 'pant_waist', label: 'Pant Waist' },
      { key: 'pant_seat', label: 'Pant Seat/Hip' },
    ],
    SAREE_FALL_PICO: [
      { key: 'length', label: 'Saree Length' },
      { key: 'waist', label: 'Waist' },
      { key: 'fall_length', label: 'Fall Length' },
    ],
    OTHER: [
      { key: 'a', label: 'Measurement A' },
      { key: 'b', label: 'Measurement B' },
      { key: 'c', label: 'Measurement C' },
    ],
  }

