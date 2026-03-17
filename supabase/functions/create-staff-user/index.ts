import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

console.log("Hello from create-staff-user!")

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { email, password, displayName, role, batchId, permissions } = await req.json()

        // 1. Validate the user calling this function is a superadmin or admin
        const authHeader = req.headers.get('Authorization')!
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            { global: { headers: { Authorization: authHeader } } }
        )

        const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
        if (authError || !user) throw new Error('Unauthorized')

        // Fetch the caller's role
        const { data: callerProfile } = await supabaseClient
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single()

        if (!callerProfile || (callerProfile.role !== 'admin' && callerProfile.role !== 'superadmin')) {
            throw new Error('Forbidden: Only admins can create staff users')
        }

        // 2. Initialize the admin client to bypass restrictions
        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        // 3. Create the user in Supabase Auth
        // Because we use the admin client, this doesn't sign out the current user
        const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirm the email
            user_metadata: { display_name: displayName, role },
        })

        if (createError) throw createError

        // 4. Create the user profile in the `users` table
        const { error: profileError } = await supabaseAdmin
            .from('users')
            .insert({
                id: authData.user.id,
                email,
                display_name: displayName,
                role,
                batch_id: batchId,
                permissions: permissions || {},
            })

        if (profileError) throw profileError

        return new Response(
            JSON.stringify({ userId: authData.user.id, message: "Staff user created successfully" }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400,
            },
        )
    }
})
