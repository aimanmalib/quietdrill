"""Start Orca with its --debug-file line-buffered, so the log can be read while Orca runs.
Usage: python3 orca-line-log.py <path to orca> <orca arguments...>"""
import builtins
import runpy
import sys

_open = builtins.open


def _line_open(file, mode="r", *args, **kwargs):
    if "w" in str(mode) and "b" not in str(mode) and str(file).endswith(".log"):
        kwargs["buffering"] = 1
    return _open(file, mode, *args, **kwargs)


builtins.open = _line_open
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name="__main__")
