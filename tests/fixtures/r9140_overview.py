# what the overview of the owner (LC197) gets from the server, for tests/suites/r9140.py
OV = {'ok': True, 'today': '2026-12-26', 'weeks': [{'w': '2026-11-%02d' % (3 + i), 'trained': i * 3, 'three': i} for i in range(8)], 'now': {'today': 4, 'week': 20, 'month': 60, 'new': 9},
      'countries': [{'c': 'IN', 'n': 40, 'a': 12}, {'c': 'NG', 'n': 11, 'a': 3}, {'c': 'BE', 'n': 5, 'a': 2}], 'groups': [{'w': '2026-12-21', 'n': 9, 'signed': 3, 'd1': 2, 'd7': 0, 'd30': 0, 'three': 0}, {'w': '2026-11-09', 'n': 10, 'signed': 4, 'd1': 5, 'd7': 3, 'd30': 1, 'three': 2}],
      'pages': {'since': '2026-12-20', 'people': 20, 'rows': []}, 'works': {'yes': {'n': 12, 'gain': 64}, 'no': {'n': 30, 'gain': 11}},
      'sales': [{'at': '2026-12-25T10:00:00Z', 'what': 'pro', 'cents': 999, 'who': 'Priya', 'src': 'reel12', 'days': 1, 'said': 'Shall we start?', 'auto': True, 'status': 'paid'}],
      'nudge': [{'uid': 'u', 'name': 'Tomas', 'tier': 'pro', 'last': '2026-12-18', 'n': 3, 'cost': 'T'}],
      'asked': [{'id': 3, 'at': '2026-12-20T00:00:00Z', 'text': 'The board is small', 'who': 'Priya', 'can_tell': True, 'state': ''}], 'costs': [{'id': 1, 'name': 'Claude', 'cents': 2000, 'every': 'month'}], 'db': {'mb': 88, 'big': [{'t': 'lc72_msgs', 'mb': 3}]}}
MONTH_ = {'ok': True, 'month': {'month': '2026-12', 'income': 1998, 'costs': 2000, 'left': -2}, 'before': {'month': '2026-11'}, 'text': 'December 2026: two sales.'}
