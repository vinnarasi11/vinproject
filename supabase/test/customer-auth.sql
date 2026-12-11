-- Run against a disposable database with all migrations applied.
BEGIN;
DO $test$
DECLARE
    customer_id uuid := gen_random_uuid();
    admin_id uuid := gen_random_uuid();
    pending_id uuid := gen_random_uuid();
    first_grant text := repeat('a', 64);
    second_grant text := repeat('b', 64);
BEGIN
    INSERT INTO auth.users (id, phone, phone_confirmed_at, raw_user_meta_data)
    VALUES
        (customer_id, '12025550141', now(), '{"full_name":" Customer ","contact_email":"customer@example.invalid","role":"super_admin"}'),
        (admin_id, '12025550142', now(), '{"full_name":"Administrator"}'),
        (pending_id, '12025550143', NULL, '{"full_name":"Pending"}');

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = customer_id AND full_name = 'Customer'
        AND phone = '12025550141' AND contact_email = 'customer@example.invalid') THEN
        RAISE EXCEPTION 'Auth insert did not persist the customer profile';
    END IF;
    IF EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = customer_id) THEN
        RAISE EXCEPTION 'Signup metadata assigned an administrator role';
    END IF;
    INSERT INTO public.admin_roles (user_id, role) VALUES (admin_id, 'analyst');
    IF NOT public.customer_can_recover_phone('+12025550141')
        OR public.customer_can_recover_phone('+12025550142')
        OR public.customer_can_recover_phone('+12025550143') THEN
        RAISE EXCEPTION 'Recovery eligibility does not isolate eligible customers';
    END IF;
    IF has_function_privilege('anon', 'public.issue_customer_recovery_grant(uuid,text)', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.consume_customer_recovery_grant(text)', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.customer_can_recover_phone(text)', 'EXECUTE')
        OR has_table_privilege('authenticated', 'public.customer_recovery_grants', 'SELECT') THEN
        RAISE EXCEPTION 'Recovery access is exposed to a public role';
    END IF;
    IF public.issue_customer_recovery_grant(admin_id, first_grant)
        OR NOT public.issue_customer_recovery_grant(customer_id, first_grant)
        OR NOT public.issue_customer_recovery_grant(customer_id, second_grant) THEN
        RAISE EXCEPTION 'Recovery grant issuance failed';
    END IF;
    IF public.consume_customer_recovery_grant(first_grant) IS NOT NULL
        OR public.consume_customer_recovery_grant(second_grant) IS DISTINCT FROM customer_id THEN
        RAISE EXCEPTION 'Recovery grant replacement or consumption failed';
    END IF;
    IF public.consume_customer_recovery_grant(second_grant) IS NOT NULL THEN
        RAISE EXCEPTION 'Recovery grant could be reused';
    END IF;
    PERFORM public.issue_customer_recovery_grant(customer_id, first_grant);
    UPDATE public.customer_recovery_grants SET expires_at = now() - interval '1 second' WHERE user_id = customer_id;
    IF public.consume_customer_recovery_grant(first_grant) IS NOT NULL THEN
        RAISE EXCEPTION 'Expired recovery grant was accepted';
    END IF;
END;
$test$;
ROLLBACK;
