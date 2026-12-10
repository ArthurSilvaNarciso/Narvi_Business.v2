#!/usr/bin/env bash
# Sobe um Postgres 16 temporário na porta 54329 para os testes de banco.
set -e
PGBIN=/usr/lib/postgresql/16/bin
DIR=${PGTEST_DIR:-/tmp/tododia-pg}
if [ "$1" = "stop" ]; then $PGBIN/pg_ctl -D $DIR stop -m fast >/dev/null 2>&1 || true; exit 0; fi
rm -rf $DIR && mkdir -p $DIR && chown -R postgres $DIR 2>/dev/null || true
run(){ if [ "$(id -u)" = "0" ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$PGBIN/initdb -D $DIR -U postgres --auth=trust >/dev/null"
run "$PGBIN/pg_ctl -D $DIR -o '-p ${PGTEST_PORT:-54329} -k /tmp -c listen_addresses=' -l $DIR/log start >/dev/null"
sleep 1
echo started
