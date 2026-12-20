import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MAX_NAME_LENGTH } from '../../constants/defaults';
import { AddNameForm } from './AddNameForm';

const renderForm = () => {
  const onAddName = vi.fn();
  const onBulkImport = vi.fn();
  render(<AddNameForm onAddName={onAddName} onBulkImport={onBulkImport} />);
  const input = screen.getByPlaceholderText('Enter name...');
  return { onAddName, onBulkImport, input };
};

describe('AddNameForm', () => {
  it('rejects a name longer than the maximum length', () => {
    const { onAddName, input } = renderForm();

    // fireEvent bypasses the maxLength attribute, which a paste cannot
    fireEvent.change(input, { target: { value: 'A'.repeat(MAX_NAME_LENGTH + 1) } });
    fireEvent.submit(screen.getByLabelText('Add name').closest('form') as HTMLFormElement);

    expect(screen.getByText(`Name must be ${MAX_NAME_LENGTH} characters or less`)).toBeVisible();
    expect(onAddName).not.toHaveBeenCalled();
  });

  it('warns only once the counter reaches the maximum length', () => {
    const { input } = renderForm();

    fireEvent.change(input, { target: { value: 'A'.repeat(MAX_NAME_LENGTH - 10) } });
    expect(screen.getByText(`${MAX_NAME_LENGTH - 10}/${MAX_NAME_LENGTH}`)).toHaveClass(
      'text-white/50'
    );

    fireEvent.change(input, { target: { value: 'A'.repeat(MAX_NAME_LENGTH) } });
    expect(screen.getByText(`${MAX_NAME_LENGTH}/${MAX_NAME_LENGTH}`)).toHaveClass('text-red-400');
  });

  it('rejects an empty name', () => {
    const { onAddName } = renderForm();

    fireEvent.submit(screen.getByLabelText('Add name').closest('form') as HTMLFormElement);

    expect(screen.getByText('Name cannot be empty')).toBeVisible();
    expect(onAddName).not.toHaveBeenCalled();
  });

  it('adds pasted names, one per line', async () => {
    const user = userEvent.setup();
    const { onBulkImport } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Paste names' }));
    await user.type(screen.getByRole('textbox', { name: 'Paste names' }), 'Ana{Enter}{Enter}Bo');
    await user.click(screen.getByRole('button', { name: 'Add names' }));

    expect(onBulkImport).toHaveBeenCalledWith(['Ana', 'Bo']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the error inside the paste dialog when no line is a valid name', async () => {
    const { onBulkImport } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Paste names' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Paste names' }), {
      target: { value: 'A'.repeat(MAX_NAME_LENGTH + 1) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add names' }));

    expect(screen.getByRole('dialog')).toHaveTextContent('No valid names to import');
    expect(onBulkImport).not.toHaveBeenCalled();
  });
});
