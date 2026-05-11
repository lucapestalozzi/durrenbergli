export interface Owner {
  id: string
  name: string
  emails: string[]
  months: number[]
}

export interface Booking {
  id: string
  guest_name: string
  guest_email: string
  guest_phone: string | null
  start_date: string
  end_date: string
  num_persons: number
  num_nights: number
  status: 'pending' | 'confirmed' | 'rejected'
  confirm_token: string
  reject_token: string
  total_price: number
  created_at: string
}

export interface BookedRange {
  start_date: string
  end_date: string
  status: 'pending' | 'confirmed' | 'rejected'
  guest_name: string
}
