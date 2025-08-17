import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const { tee_time_id, user_id } = await request.json()
    
    if (!tee_time_id || !user_id) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Insert application into tee_time_applications table
    const { data, error } = await supabase
      .from('tee_time_applications')
      .insert({
        tee_time_id,
        applicant_id: user_id,
        status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Failed to submit application' },
        { status: 500 }
      )
    }

    // Create notification for tee time creator
    const { error: notificationError } = await supabase
      .rpc('create_notification', {
        user_id_param: user_id,
        type_param: 'tee_time_application',
        title_param: 'New Tee Time Application',
        message_param: 'Someone wants to join your tee time!',
        related_id_param: tee_time_id
      })

    if (notificationError) {
      console.error('Notification error:', notificationError)
      // Don't fail the request if notification fails
    }

    return NextResponse.json({ 
      success: true, 
      application: data 
    })

  } catch (error) {
    console.error('Error applying to tee time:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
