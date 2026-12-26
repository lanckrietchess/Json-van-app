#!/usr/bin/env python3
"""Games of Mathijs (9.134.0): the same analysis as tools/master_games.py, for Kyenzo's student, in student/data (workflow student-games.yml).
   python3 tools/student_games.py <year> <half>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import master_games as m

if __name__ == '__main__':
    m.OUT = os.path.join('student', 'data')
    m.run_year('botjemathijs', int(sys.argv[1]), 4, 60000, half=int(sys.argv[2]))
