"""Offline-only free-quota dashboard and capacity report. No API calls or credentials."""
import argparse
import json
import math
from pathlib import Path

MIB = 1024 * 1024
CHUNK_BYTES = 256 * 1024
CHUNK_MAX_BYTES = 5 * MIB
CHUNK_PILOT_CHANNELS = 30

# Published planning ceilings; operators must verify their actual account separately.
DEFAULT_LIMITS = {
    'worker_requests_day': 100000, 'worker_cpu_ms_invocation': 10,
    'd1_reads_day': 5000000, 'd1_writes_day': 100000,
    'd1_database_bytes': 500000000, 'd1_account_bytes': 5000000000,
    'd1_databases': 10, 'sync_channels': 500,
    'backup_envelope_bytes': 768 * 1024, 'pages_builds_month': 500,
    'pages_files_project': 20000, 'pages_largest_asset_bytes': 25 * MIB,
    'codespaces_core_hours_month': 120, 'codespaces_storage_gb_month': 15,
}
# These are observations, not provider thresholds. No invented billing ceiling.
OBSERVATIONS = {
    'worker_errors_day', 'worker_throttled_requests_day',
    'github_actions_standard_minutes_month', 'github_actions_artifact_bytes',
}
PER_OBJECT = {'backup_envelope_bytes', 'sync_largest_chunk_bytes',
              'sync_chunks_per_generation', 'worker_cpu_ms_invocation',
              'pages_largest_asset_bytes'}
STATUS_ORDER = ['normal', 'monitor', 'review', 'restrict', 'stop']


def valid_number(value):
    # Avoid accepting booleans, NaN, infinity, negatives or overflow converting huge integers.
    return (type(value) in (int, float) and value >= 0 and
            (not isinstance(value, float) or math.isfinite(value)) and value <= 10**18)


def status_for(value, limit):
    # Compare raw values before rounding the displayed percentage.
    return ('stop' if value >= limit else 'restrict' if value >= .85 * limit
            else 'review' if value >= .7 * limit else 'monitor' if value >= .5 * limit
            else 'normal')


def limits_for(profile, channel_cap=None):
    limits = dict(DEFAULT_LIMITS)
    if profile == 'chunked-v2':
        limits.update(sync_channels=CHUNK_PILOT_CHANNELS,
                      sync_staging_channels=CHUNK_PILOT_CHANNELS,
                      backup_envelope_bytes=CHUNK_MAX_BYTES,
                      sync_largest_chunk_bytes=CHUNK_BYTES,
                      sync_chunks_per_generation=CHUNK_MAX_BYTES // CHUNK_BYTES,
                      sync_payload_bytes=2 * CHUNK_PILOT_CHANNELS * CHUNK_MAX_BYTES)
    elif profile != 'legacy-v1':
        raise ValueError('Unknown profile')
    if channel_cap is not None:
        if type(channel_cap) is not int or not 1 <= channel_cap <= limits['sync_channels']:
            raise ValueError(f'Channel cap must be 1–{limits["sync_channels"]}; never increase the pilot here')
        limits['sync_channels'] = channel_cap
        if profile == 'chunked-v2':
            limits.update(sync_staging_channels=channel_cap,
                          sync_payload_bytes=2 * channel_cap * CHUNK_MAX_BYTES)
    return limits


def tighter_limits(limits, overrides):
    if not isinstance(overrides, dict) or not set(overrides) <= set(limits):
        raise ValueError('Limit overrides must be an object with known keys')
    result = dict(limits)
    for key, value in overrides.items():
        if not valid_number(value) or not 0 < value <= limits[key]:
            raise ValueError(f'Limit override must be positive and no higher than the planning ceiling: {key}')
        result[key] = value
    return result


def assess(metrics, limits=DEFAULT_LIMITS):
    rows = []
    for name, limit in limits.items():
        scope = 'per-object' if name in PER_OBJECT else 'resource'
        value = metrics.get(name)
        if value is None:
            rows.append({'metric': name, 'limit': limit, 'scope': scope, 'status': 'unverified'})
            continue
        if not valid_number(value):
            raise ValueError(f'Invalid value: {name}')
        rows.append({'metric': name, 'value': value, 'limit': limit, 'scope': scope,
                     'percent': round(100 * value / limit, 2), 'status': status_for(value, limit)})
    return rows


def report(metrics, limits):
    if not isinstance(metrics, dict) or not set(metrics) <= set(limits) | OBSERVATIONS:
        raise ValueError('Unknown metric; do not include identifiers, tokens or personal data.')
    rows = assess(metrics, limits)
    observations = []
    for name in sorted(OBSERVATIONS):
        value = metrics.get(name)
        if value is not None and not valid_number(value):
            raise ValueError(f'Invalid value: {name}')
        observations.append({'metric': name, 'value': value,
                             'status': 'observed' if value is not None else 'unverified'})
    known = [r['status'] for r in rows if r['scope'] == 'resource' and r['status'] != 'unverified']
    unknown = [r['metric'] for r in rows if r['status'] == 'unverified']
    worst = max(known, key=STATUS_ORDER.index) if known else 'unverified'
    return {'limits': 'Planning ceilings only; verify account limits and Free plan. No billing guarantee.',
            'worst_observed_resource_status': worst, 'unverified_metrics': unknown,
            'interpretation': 'Per-object limits apply to an individual request, file or backup. '
                              'Absent metrics are not evidence of headroom. Never admit new real users from this report alone.',
            'metrics': rows, 'observations': observations}


def scenarios(profile, channel_cap=None, envelope_bytes=None):
    """Illustrative demand budget for offline learners; no empirical provider row charges."""
    limits = limits_for(profile, channel_cap)
    cap = limits['sync_channels']
    maximum = limits['backup_envelope_bytes']
    size = maximum if envelope_bytes is None else envelope_bytes
    if type(size) is not int or not 1 <= size <= maximum:
        raise ValueError(f'Model envelope must be 1–{maximum} serialized bytes')
    chunks = math.ceil(size / CHUNK_BYTES) if profile == 'chunked-v2' else 1
    # One manifest plus n chunks downloaded, reservation plus n chunks uploaded and commit.
    operations = 2 * chunks + 3 if profile == 'chunked-v2' else 2
    writes = 4 * chunks + 16 if profile == 'chunked-v2' else 2
    reads = operations * 4 if profile == 'chunked-v2' else 4
    copies = 2 if profile == 'chunked-v2' else 1

    def estimate(active, channels):
        cycles = active * 2
        return {'worker_requests_day': cycles * operations * 2,
                'd1_reads_day_planning': cycles * reads,
                'd1_writes_day_planning': cycles * writes,
                # Worst occupied payload for channels regardless of chosen traffic envelope size.
                'max_payload_storage_bytes': channels * copies * maximum,
                'max_payload_storage_pct_single_db': round(100 * channels * copies * maximum /
                                                            limits['d1_database_bytes'], 2)}

    rows = []
    for learners in (100, 1000, 5000, 10000, 50000, 100000):
        registered = math.ceil(learners * 5 / 100)
        requested_active = math.ceil(registered * 40 / 100)
        admitted = min(registered, cap)
        active = min(math.ceil(admitted * 40 / 100), requested_active)
        rows.append({'total_learners': learners, 'daily_active_learners': math.ceil(learners * 20 / 100),
                     'normal_study_dynamic_requests': 0, 'sync_registrations_demand': registered,
                     'sync_daily_active_demand': requested_active, 'unrestricted_demand': estimate(requested_active, registered),
                     'admitted_sync_channels': admitted, 'admitted_sync_daily_active': active,
                     'admitted_demand': estimate(active, admitted)})
    return {'type': 'unmeasured capacity model, not admission policy or provider billing forecast',
            'profile': profile, 'channel_cap': cap, 'serialized_envelope_bytes': size,
            'max_serialized_envelope_bytes': maximum, 'chunks_per_envelope': chunks,
            'generations_reserved_per_channel': copies, 'assumptions': {
                'daily_active_learners_pct': 20, 'sync_enrollment_pct_of_total': 5,
                'sync_daily_active_pct_of_enrolled': 40, 'cycles_per_active_per_day': 2,
                'authenticated_operations_per_full_cycle': operations,
                'max_assumed_preflights_per_cycle': operations,
                'd1_reads_per_full_cycle_planning': reads, 'd1_writes_per_full_cycle_planning': writes,
                'note': 'Successful full transfer planning coefficients; not measured statement charges. '
                        'Retries, conflicts, failed authentication, other account usage, index overhead, cleanup and '
                        'page slack are not included. Payload bytes omit all database overhead. Ceilings and CPU risk '
                        'must be checked with provider dashboard and controlled synthetic tests.'},
            'all_admitted_channels_sync_daily': estimate(cap, cap), 'rows': rows}


def self_test():
    assert [r['status'] for r in assess({'a': 49, 'b': 50, 'c': 70, 'd': 85, 'e': 100, 'f': 0},
                                       {k: 100 for k in 'abcdefg'})] == [
                                           'normal', 'monitor', 'review', 'restrict', 'stop', 'normal', 'unverified']
    limits = limits_for('chunked-v2')
    assert limits['sync_payload_bytes'] == 30 * 2 * 5 * MIB
    assert limits_for('chunked-v2', 1)['sync_payload_bytes'] == 2 * 5 * MIB
    assert tighter_limits(limits, {'worker_requests_day': 999})['worker_requests_day'] == 999
    r = report({'worker_requests_day': 85000, 'backup_envelope_bytes': 5 * MIB,
                'worker_errors_day': 2}, limits)
    assert r['worst_observed_resource_status'] == 'restrict' and 'sync_channels' in r['unverified_metrics']
    assert report({}, limits)['worst_observed_resource_status'] == 'unverified'
    for bad in [True, float('nan'), float('inf'), -1, 10**20, '1']:
        try:
            report({'worker_requests_day': bad}, limits)
        except ValueError:
            pass
        else:
            raise AssertionError('Invalid metric accepted')
    for fn, args in [(report, ({'unknown': 1}, limits)), (limits_for, ('chunked-v2', 31)),
                     (scenarios, ('chunked-v2', 30, 5 * MIB + 1)),
                     (tighter_limits, (limits, {'worker_requests_day': 100001}))]:
        try:
            fn(*args)
        except ValueError:
            pass
        else:
            raise AssertionError('Invalid input accepted')
    legacy = scenarios('legacy-v1')
    chunked = scenarios('chunked-v2')
    assert legacy['assumptions']['authenticated_operations_per_full_cycle'] == 2
    assert chunked['chunks_per_envelope'] == 20
    assert chunked['all_admitted_channels_sync_daily']['worker_requests_day'] == 5160
    assert chunked['rows'][-1]['admitted_sync_channels'] == 30
    assert chunked['rows'][-1]['unrestricted_demand']['worker_requests_day'] == 344000
    assert chunked['all_admitted_channels_sync_daily']['max_payload_storage_bytes'] == 314572800
    assert scenarios('chunked-v2', 1, CHUNK_BYTES + 1)['chunks_per_envelope'] == 2
    print('PASS quota thresholds, strict aggregate metrics, tighter limits, pilot caps and scenario calculations')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('metrics', nargs='?', type=Path, help='JSON object with aggregate dashboard measurements.')
    p.add_argument('--profile', choices=('legacy-v1', 'chunked-v2'), default='legacy-v1')
    p.add_argument('--channel-cap', type=int, help='Actual configured pilot cap (no higher than profile ceiling).')
    p.add_argument('--limits', type=Path, help='JSON of account-specific limits; only narrower overrides allowed.')
    p.add_argument('--scenarios', action='store_true', help='Model synthetic learner demand with no network.')
    p.add_argument('--envelope-bytes', type=int, help='Model serialized payload size (defaults to profile maximum).')
    p.add_argument('--self-test', action='store_true')
    args = p.parse_args()
    if args.self_test:
        self_test()
        return
    try:
        limits = limits_for(args.profile, args.channel_cap)
        if args.scenarios:
            if args.metrics or args.limits:
                raise ValueError('Use --scenarios separately from hand-entered metrics and limits.')
            output = scenarios(args.profile, args.channel_cap, args.envelope_bytes)
        else:
            if args.metrics is None or args.envelope_bytes is not None:
                raise ValueError('Provide aggregate metrics JSON or choose --scenarios.')
            if args.limits:
                limits = tighter_limits(limits, json.loads(args.limits.read_text()))
            output = report(json.loads(args.metrics.read_text()), limits)
        print(json.dumps(output, indent=2, allow_nan=False))
    except (ValueError, OSError) as exc:
        p.error(str(exc))


if __name__ == '__main__':
    main()
