#!/usr/bin/env bash
# Local test of schema.sql against plain Postgres. Usage: tools/dbtest/run.sh <socket dir> <port>
set -u
H=$1; P=$2; DB=stonesoup_test
PSQL="psql -h $H -p $P -U postgres -v ON_ERROR_STOP=1 -q"
cd "$(dirname "$0")/../.."
psql -h $H -p $P -U postgres -qc "drop database if exists $DB" -c "create database $DB"
$PSQL -d $DB -f tools/dbtest/supabase-stub.sql
$PSQL -d $DB -f supabase/schema.sql
$PSQL -d $DB -f supabase/schema.sql   # re-run must be safe
$PSQL -d $DB -f supabase/seed.sql
$PSQL -d $DB -f supabase/seed.sql     # re-run must be safe
$PSQL -d $DB -c "insert into admins values ('host@example.com')"
q() { psql -h $H -p $P -U postgres -d $DB -Atq -c "$1" 2>&1; }
asanon() { psql -h $H -p $P -U postgres -d $DB -Atq -c "set role anon; $1" 2>&1; }
ashost() { psql -h $H -p $P -U postgres -d $DB -Atq -c "set request.jwt.claims='{\"email\":\"HOST@example.com\",\"role\":\"authenticated\"}'; set role authenticated; $1" 2>&1; }
asother() { psql -h $H -p $P -U postgres -d $DB -Atq -c "set request.jwt.claims='{\"email\":\"intruder@example.com\",\"role\":\"authenticated\"}'; set role authenticated; $1" 2>&1; }
echo "counts: $(q "select (select count(*) from ingredients)||' ingredients, '||(select count(*) from story_pages)||' pages, '||(select count(*) from event_settings)||' event row'")"
echo "--- guest claims"
echo "ana:        $(asanon "select claim_ingredients('  Ana  ', 'Can''t wait!', array['crab','corn'])")"
echo "ana again:  $(asanon "select claim_ingredients('ana', null, array['tofu'])")"
echo "ben taken:  $(asanon "select claim_ingredients('Ben', null, array['tofu','crab'])")"
echo "ben saved?: $(q "select count(*) from players where name='Ben'") players; tofu claimed_by=$(q "select coalesce(claimed_by::text,'null') from ingredients where id='tofu'")"
echo "no pick:    $(asanon "select claim_ingredients('Ben', null, array[]::text[])")"
echo "bad name:   $(asanon "select claim_ingredients('   ', null, array['tofu'])")"
echo "31 chars:   $(asanon "select claim_ingredients(repeat('x',31), null, array['tofu'])")"
echo "141 msg:    $(asanon "select claim_ingredients('Cy', repeat('m',141), array['tofu'])")"
echo "unknown id: $(asanon "select claim_ingredients('Cy', null, array['caviar'])")"
echo "--- guests cannot write directly"
echo "insert:     $(asanon "insert into players(name) values ('Hacker')")"
echo "update:     $(asanon "update ingredients set claimed_by=null")"
echo "delete:     $(asanon "delete from players")"
echo "reset rpc:  $(asanon "select admin_reset_all()")"
echo "read admins:$(asanon "select * from admins")"
echo "--- signed in, not the host"
echo "update:     $(asother "update ingredients set name='x' where id='corn'; select name from ingredients where id='corn'")"
echo "reset rpc:  $(asother "select admin_reset_all()")"
echo "--- host"
echo "rename:     $(ashost "update players set message='edited by host' where name='Ana' returning message")"
echo "reassign:   $(ashost "update ingredients set claimed_by=(select id from players where name='Ana') where id='tofu' returning id")"
echo "set list:   $(ashost "select admin_set_player_ingredients((select id from players where name='Ana'), array['tofu','lamb']); select string_agg(id, ',' order by id) from ingredients where claimed_by=(select id from players where name='Ana')")"
echo "--- race: two guests grab 'mussels' at the same moment"
psql -h $H -p $P -U postgres -d $DB -Atq -c "set role anon; begin; select 'A: '||claim_ingredients('Dee', null, array['mussels','pasta'])::text; select pg_sleep(1.5); commit;" > /tmp/raceA 2>&1 &
sleep 0.3
psql -h $H -p $P -U postgres -d $DB -Atq -c "set role anon; select 'B: '||claim_ingredients('Eli', null, array['potato','mussels'])::text;" > /tmp/raceB 2>&1 &
wait
cat /tmp/raceA /tmp/raceB
echo "mussels owner: $(q "select p.name from ingredients i join players p on p.id=i.claimed_by where i.id='mussels'")  potato owner: $(q "select coalesce(claimed_by::text,'free') from ingredients where id='potato'")  Eli saved: $(q "select count(*) from players where name='Eli'")"
echo "--- 'Just me!' allowed only when everything is taken"
q "update ingredients set claimed_by=(select id from players where name='Dee') where claimed_by is null" >/dev/null
echo "just me:    $(asanon "select claim_ingredients('Fay', 'Bringing appetite', array[]::text[])")"
echo "--- host reset"
echo "reset:      $(ashost "select admin_reset_all(); select count(*) from players")  claimed left: $(q "select count(*) from ingredients where claimed_by is not null")"
