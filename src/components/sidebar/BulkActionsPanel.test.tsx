import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BulkActionsPanel } from './BulkActionsPanel';

const renderPanel = (props: { hasNames?: boolean; hasSelections?: boolean } = {}) => {
  const onClearSelections = vi.fn();
  const onResetList = vi.fn();
  render(
    <BulkActionsPanel
      hasNames={props.hasNames ?? true}
      hasSelections={props.hasSelections ?? true}
      onClearSelections={onClearSelections}
      onResetList={onResetList}
    />
  );
  return { onClearSelections, onResetList };
};

describe('BulkActionsPanel', () => {
  it('clears counts without a confirmation', async () => {
    const { onClearSelections } = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Clear counts' }));

    expect(onClearSelections).toHaveBeenCalledTimes(1);
  });

  it('explains that reset round also clears availability before it runs', async () => {
    const { onResetList } = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Reset round' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('exclusions and availability dates');
    expect(onResetList).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Reset round' }));

    expect(onResetList).toHaveBeenCalledTimes(1);
  });

  it('disables both actions when there is nothing to clear', () => {
    renderPanel({ hasNames: false, hasSelections: false });

    expect(screen.getByRole('button', { name: 'Clear counts' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reset round' })).toBeDisabled();
  });
});
