# Tests

Tests must verify mathematical correctness and application behavior. The guide requires at least five cases covering valid, different, minimum, maximum or larger, and invalid inputs. Also include zero values, incomplete inputs, large-result inputs, and relevant boundary conditions.

## Running the tests

```sh
python -m unittest tests/test_reachflow.py   # algorithm tests
node tests/ui/ui_check.mjs                   # UI checks in headless Chrome against the real backend (see docs/ui-verification.md)
```
